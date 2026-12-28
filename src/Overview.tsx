import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Output } from '../apps/api/src/access/contracts'
import { orderStream, request, watchSession, type Access } from './access'
import { inLane, lanes, today } from './fulfillment'
import { Icon } from './Icons'
import { watchOrders } from './live'
import { hourLabel } from './Menu'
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
      <h2 id="week-title">Dana masuk 7 hari</h2>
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
        <p className="blank">Belum ada dana masuk minggu ini.</p>
      )}
      {top > 0 && (
      <details>
        <summary>Tabel</summary>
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
      )}
    </section>
  )
}

const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit' })
function nowMinute() {
  const [hour, minute] = clock.format(new Date()).split(':').map(Number)
  return hour * 60 + minute
}

function Service({ store, access, saved }: { store: Store; access: Access; saved: (s: Store) => void }) {
  const [minute, setMinute] = useState(nowMinute)
  useEffect(() => {
    const timer = setInterval(() => setMinute(nowMinute()), 60000)
    return () => clearInterval(timer)
  }, [])
  const opens = store.opensAtMinute
  const closes = store.closesAtMinute
  const passed = Math.min(100, Math.max(0, ((minute - opens) / (closes - opens)) * 100))
  const tasks = [
    !store.hours.some((h) => h.capacity) && 'Isi kuota dapur',
    !store.limits.some((l) => l.capacity) && 'Isi batas pizza',
  ].filter((t) => typeof t === 'string')
  return (
    <section className={'panel service ' + (store.paused ? 'paused' : 'live')}>
      <span className="service-fire">
        <Icon name="flame" size={36} />
      </span>
      <div className="service-state">
        <h2>{store.paused ? 'Dijeda' : 'Menerima pesanan'}</h2>
        <div className="service-day">
          <span>{hourLabel(opens)}</span>
          <span className="service-track" aria-hidden="true">
            <i style={{ width: passed + '%' }} />
          </span>
          <span>{hourLabel(closes)}</span>
        </div>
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
      {tasks.length > 0 && (
        <ul className="tasks">
          {tasks.map((task) => (
            <li key={task}>
              <Link to="/staf/jadwal">
                <Icon name="alert" size={18} />
                {task}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// The same four lanes as the order board, as live counts.
function Pipeline() {
  const [orders, setOrders] = useState<Row[]>()
  const [failed, setFailed] = useState(false)
  const [money, setMoney] = useState({ refunds: 0, cases: 0 })
  useEffect(
    () =>
      watchOrders(
        orderStream('/staff/events'),
        () => request('staffOrders', { limit: '100' }),
        (result) => {
          setOrders(result.items)
          setFailed(false)
          return result.items
        },
        () => {
          setOrders(undefined)
          setFailed(true)
        },
        () => {},
      ),
    [],
  )
  useEffect(
    () =>
      watchSession(async () => {
        try {
          const [refunds, cases] = await Promise.all([
            request('refunds', undefined),
            request('paymentCases', undefined),
          ])
          setMoney({
            refunds: refunds.items.filter((r) => ['REQUESTED', 'MANUAL', 'REVIEW'].includes(r.state)).length,
            cases: cases.items.length,
          })
        } catch {
          // The next tick reads the counts again.
        }
      }, 30000),
    [],
  )
  const count = (lane: (typeof lanes)[number]) => orders?.filter((o) => inLane(lane, o.fulfillmentStatus)).length
  return (
    <section aria-label="Pesanan berjalan">
      <ul className="pipeline">
        {lanes.map((lane) => (
          <li key={lane.id} className={lane.id === 'new' && count(lane) ? 'hot' : ''}>
            <Link to="/staf/pesanan">
              <Icon name={lane.icon} size={24} />
              <b>{count(lane) ?? '–'}</b>
              {lane.label}
            </Link>
          </li>
        ))}
      </ul>
      {failed && (
        <p role="alert" className="error">
          Pesanan belum bisa dibaca. Dicoba lagi otomatis.
        </p>
      )}
      {(money.refunds > 0 || money.cases > 0) && (
        <ul className="alerts">
          {money.refunds > 0 && (
            <li>
              <Link to="/staf/pembayaran">
                <Icon name="refund" />
                <span>Pengembalian menunggu</span>
                <b>{money.refunds}</b>
              </Link>
            </li>
          )}
          {money.cases > 0 && (
            <li>
              <Link to="/staf/pembayaran">
                <Icon name="alert" />
                <span>Pembayaran perlu dicek</span>
                <b>{money.cases}</b>
              </Link>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

function Trend({ now, before, money = false }: { now: number; before: number; money?: boolean }) {
  const change = now - before
  const amount = money ? short.format(Math.abs(change)) : Math.abs(change)
  return (
    <dd className="was">
      {change ? (change > 0 ? '+' : '−') + amount + ' dari kemarin' : 'Sama seperti kemarin'}
    </dd>
  )
}

export function Overview({ access }: { access: Access }) {
  const { store, setStore, waiting } = useShop()
  const { week, failed } = useWeek()
  const now = week?.at(-1)
  const before = week?.at(-2)
  const figures = now &&
    before &&
    ([
      ['Dana masuk', 'card', now.gross, before.gross],
      ['Pesanan', 'orders', now.orders, before.orders],
      ['Selesai', 'check', now.completed, before.completed],
      ['Batal', 'close', now.cancelled, before.cancelled],
    ] as const)
  return (
    <>
      <Head title="Ringkasan" note={full.format(new Date(today()))} />
      <div className="stack">
        {store ? <Service store={store} access={access} saved={setStore} /> : waiting}
        <Pipeline />
        <div className="overview-grid">
          {week && <Week week={week} />}
          {figures ? (
            <dl className="figures panel">
              {figures.map(([label, icon, value, previous]) => (
                <div key={label}>
                  <dt>
                    <Icon name={icon} size={18} />
                    {label}
                  </dt>
                  <dd>{icon === 'card' ? rupiah(value) : value}</dd>
                  <Trend now={value} before={previous} money={icon === 'card'} />
                </div>
              ))}
            </dl>
          ) : (
            <p role="status">{failed ? 'Laporan belum bisa dimuat. Dicoba lagi otomatis.' : 'Membaca laporan…'}</p>
          )}
        </div>
      </div>
    </>
  )
}
