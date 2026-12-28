import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Output } from '../apps/api/src/access/contracts'
import { orderStream, request, watchSession, type Access } from './access'
import { stages } from './fulfillment'
import { watchOrders } from './live'
import { hourLabel } from './Menu'
import { today } from './Operations'
import { rupiah } from './order'
import { Head, useShop, type Store } from './Shift'

type Daily = Output<'dailyReport'>
type Row = Output<'staffOrders'>['items'][number]
const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'short', timeZone: 'UTC' })
const full = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const short = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
const daysBack = (day: string, n: number) =>
  new Date(Date.parse(day) - n * 86400000).toISOString().slice(0, 10)

function useWeek() {
  const [week, setWeek] = useState<Daily[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    let day = ''
    let past: Daily[] = []
    const stop = watchSession(async () => {
      try {
        // Six finished days are read once. Only the current day keeps changing.
        const now = today()
        if (day !== now) {
          past = await Promise.all(
            [6, 5, 4, 3, 2, 1].map((n) => request('dailyReport', { date: daysBack(now, n) })),
          )
          day = now
        }
        const current = await request('dailyReport', { date: now })
        if (!active) return
        setWeek([...past, current])
        setFailed(false)
      } catch {
        if (active) setFailed(true)
      }
    }, 30000)
    return () => {
      active = false
      stop()
    }
  }, [])
  return { week, failed }
}

function niceTop(value: number) {
  if (!value) return 0
  const unit = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 4, 5, 10].map((n) => n * unit).find((n) => n >= value)!
}

function Week({ week }: { week: Daily[] }) {
  const top = niceTop(Math.max(...week.map((d) => d.gross)))
  return (
    <section className="panel week" aria-labelledby="week-title">
      <h2 id="week-title">Dana masuk 7 hari terakhir</h2>
      {top ? (
        <div className="bars" style={{ '--n': week.length } as React.CSSProperties}>
          <div className="bars-axis" aria-hidden="true">
            {[top, top / 2, 0].map((v) => (
              <span key={v}>{v ? short.format(v) : '0'}</span>
            ))}
          </div>
          <ul>
            {week.map((d, i) => (
              <li key={d.date} tabIndex={0} aria-label={full.format(new Date(d.date)) + ', ' + rupiah(d.gross)}>
                <span className="bar-track">
                  <span className="bar" style={{ height: (d.gross / top) * 100 + '%' }} />
                </span>
                <span className="bar-day">{i === week.length - 1 ? 'Hari ini' : weekday.format(new Date(d.date))}</span>
                <span className="bar-tip" aria-hidden="true">
                  <b>{rupiah(d.gross)}</b>
                  {full.format(new Date(d.date))}
                  <br />
                  {d.orders} pesanan
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="blank">Belum ada dana masuk minggu ini. Grafik muncul setelah pembayaran pertama.</p>
      )}
      <details>
        <summary>Lihat sebagai tabel</summary>
        <table>
          <thead>
            <tr>
              <th>Hari</th>
              <th>Pesanan</th>
              <th>Dana masuk</th>
            </tr>
          </thead>
          <tbody>
            {week.map((d) => (
              <tr key={d.date}>
                <td>{full.format(new Date(d.date))}</td>
                <td>{d.orders}</td>
                <td>{rupiah(d.gross)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

function Service({ store, access, saved }: { store: Store; access: Access; saved: (s: Store) => void }) {
  const tasks = [
    !store.hours.some((h) => h.capacity) && 'Isi kuota dapur per jam untuk hari ini',
    !store.limits.some((l) => l.capacity) && 'Isi batas pizza untuk hari ini',
  ].filter((t) => typeof t === 'string')
  return (
    <section className={'panel service ' + (store.paused ? 'paused' : 'live')}>
      <div className="panel-head">
        <div>
          <h2>{store.paused ? 'Layanan dijeda' : 'Layanan aktif'}</h2>
          <p>
            {store.paused ? 'Pelanggan bisa melihat menu, tapi belum bisa memesan.' : 'Pelanggan bisa memesan pada jam buka.'}{' '}
            {hourLabel(store.opensAtMinute)} – {hourLabel(store.closesAtMinute)} WITA.
          </p>
        </div>
        <button
          className={'button' + (store.paused ? '' : ' outline')}
          disabled={access.busy}
          onClick={() =>
            access.run(async () => {
              const next = await request(
                'editStore',
                { paused: !store.paused },
                access.session,
                undefined,
                store.version,
              )
              saved(next)
              access.setNotice(next.paused ? 'Layanan dijeda.' : 'Layanan dibuka.')
            })
          }
        >
          {store.paused ? 'Buka layanan' : 'Jeda layanan'}
        </button>
      </div>
      {tasks.length > 0 && (
        <ul className="tasks">
          {tasks.map((task) => (
            <li key={task}>
              <Link to="/staf/jadwal">{task}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Attention() {
  const [orders, setOrders] = useState<Row[]>()
  const [connection, setConnection] = useState('')
  const [money, setMoney] = useState({ refunds: 0, cases: 0 })
  useEffect(
    () =>
      watchOrders(
        orderStream('/staff/events'),
        () => request('staffOrders', {}),
        (result) => {
          setOrders(result.items)
          return result.items
        },
        () => setOrders(undefined),
        setConnection,
      ),
    [],
  )
  useEffect(
    () =>
      watchSession(async () => {
        const [refunds, cases] = await Promise.all([request('refunds', undefined), request('paymentCases', undefined)])
        setMoney({
          refunds: refunds.items.filter((r) => ['REQUESTED', 'MANUAL', 'REVIEW'].includes(r.state)).length,
          cases: cases.items.length,
        })
      }, 30000),
    [],
  )
  const urgent = orders?.filter((o) => o.attention || o.paymentStatus === 'REVIEW' || o.fulfillmentStatus === 'AWAITING_ACCEPTANCE')
  const clear = urgent && !urgent.length && !money.refunds && !money.cases
  return (
    <section className="panel attention" aria-labelledby="attention-title">
      <h2 id="attention-title">Perlu tindakan</h2>
      <p className="connection" role="status">
        {connection}
      </p>
      <ul>
        {urgent?.slice(0, 6).map((o) => (
          <li key={o.id}>
            <Link to="/staf/pesanan">
              <b>{o.number}</b>
              <span>{o.paymentStatus === 'REVIEW' ? 'Dana diperiksa' : stages[o.fulfillmentStatus]}</span>
            </Link>
          </li>
        ))}
        {money.refunds > 0 && (
          <li>
            <Link to="/staf/pembayaran">
              <b>{money.refunds} pengembalian dana</b>
              <span>Menunggu keputusan</span>
            </Link>
          </li>
        )}
        {money.cases > 0 && (
          <li>
            <Link to="/staf/pembayaran">
              <b>{money.cases} kasus pembayaran</b>
              <span>Perlu diperiksa</span>
            </Link>
          </li>
        )}
      </ul>
      {!urgent && <p>Membaca antrean…</p>}
      {clear && <p className="blank">Semua beres. Pesanan baru muncul di sini.</p>}
    </section>
  )
}

export function Overview({ access }: { access: Access }) {
  const { store, setStore, waiting } = useShop()
  const { week, failed } = useWeek()
  const now = week?.at(-1)
  const before = week?.at(-2)
  const figures = now &&
    before && [
      ['Dana masuk', rupiah(now.gross), rupiah(before.gross)],
      ['Pesanan', now.orders, before.orders],
      ['Selesai', now.completed, before.completed],
      ['Dibatalkan', now.cancelled, before.cancelled],
    ]
  return (
    <>
      <Head title="Ringkasan" note={full.format(new Date(today()))} />
      <div className="stack">
        {store ? <Service store={store} access={access} saved={setStore} /> : waiting}
        {figures ? (
          <dl className="figures panel">
            {figures.map(([label, value, previous]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
                <dd className="was">Kemarin {previous}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p role="status">{failed ? 'Laporan belum bisa dimuat. Dicoba lagi otomatis.' : 'Membaca laporan…'}</p>
        )}
        <div className="overview-grid">
          {week && <Week week={week} />}
          <Attention />
        </div>
      </div>
    </>
  )
}
