import { useEffect, useRef, useState } from 'react'
import type { Input, Output } from '../apps/api/src/access/contracts'
import { watchOrders } from './live'
import { AccessError, apiBase, request, requestKey, watchSession, type Access } from './access'
import { stages } from './fulfillment'
import { windowLabel, wita } from './Menu'
import { rupiah } from './order'
import './operations.css'

type Filters = Input<'staffOrders'>
type Ticket = Output<'tickets'>['items'][number]
type Row = Output<'staffOrders'>['items'][number]
type Detail = Output<'staffOrder'>
type Change = Input<'transition'>
type Submit = (row: Row | Ticket, change: Change) => Promise<void>
const tabs = ['Kasir', 'Dapur', 'Laporan'] as const
type View = (typeof tabs)[number]
const kitchenActions = {
  PREPARE: 'Mulai siapkan',
  BAKE: 'Mulai panggang',
  PACK: 'Selesai kemas',
}
const reasons = {
  SOLD_OUT: 'Bahan habis',
  SLOT_UNAVAILABLE: 'Waktu tidak tersedia',
  NO_COURIER: 'Kurir tidak tersedia',
  CUSTOMER_REQUEST: 'Permintaan pelanggan',
  STORE_ISSUE: 'Kendala gerai',
}
const payments = {
  PAID: 'Lunas',
  CANCELLED: 'Pembayaran dibatalkan',
  FAILED: 'Pembayaran gagal',
  EXPIRED: 'Waktu bayar habis',
  PENDING: 'Belum dibayar',
  REVIEW: 'Dana diperiksa',
  REFUND_PENDING: 'Proses pengembalian',
  REFUNDED: 'Dana dikembalikan',
}
const day = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', day: 'numeric', month: 'short' })
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Makassar' }).format(new Date())
function message(error: unknown) {
  return error instanceof AccessError ? error.message : 'Koneksi terputus. Periksa jaringan dan muat ulang.'
}

export function Operations({ access }: { access: Access }) {
  const role = access.session?.actor.role
  const [view, setView] = useState<View>(role === 'KITCHEN' ? 'Dapur' : 'Kasir')
  const [busy, setBusy] = useState(false)
  const supervisor = role === 'OWNER' || role === 'ADMIN'
  return (
    <section className="operations" aria-label="Operasional gerai">
      {supervisor && (
        <div className="ops-tabs" role="group" aria-label="Pilih layar">
          {tabs.map((label) => (
            <button key={label} aria-pressed={label === view} disabled={busy} onClick={() => setView(label)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {view === 'Laporan' ? (
        <Report />
      ) : (
        <Queue key={view} kitchen={view === 'Dapur'} access={access} busy={busy} setBusy={setBusy} />
      )}
    </section>
  )
}

function Report() {
  const [date, setDate] = useState(today)
  const [report, setReport] = useState<Output<'dailyReport'>>()
  const [error, setError] = useState('')
  const [revision, reload] = useState(0)
  useEffect(() => {
    if (!date) return
    let active = true
    const stop = watchSession(async () => {
      try {
        const result = await request('dailyReport', { date })
        if (active) {
          setReport(result)
          setError('')
        }
      } catch (e) {
        if (active) {
          setReport(undefined)
          setError(message(e))
        }
      }
    }, 60000)
    return () => {
      active = false
      stop()
    }
  }, [date, revision])
  return (
    <>
      <div className="ops-heading">
        <h2>Laporan harian</h2>
        <button className="back" onClick={() => reload(revision + 1)}>
          Muat ulang
        </button>
      </div>
      <div className="fields">
        <label>
          Tanggal laporan · WITA
          <input
            type="date"
            value={date}
            required
            onChange={(e) => {
              if (e.target.value === date) return
              setDate(e.target.value)
              setError('')
              setReport(undefined)
            }}
          />
        </label>
      </div>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : report ? (
        <>
          <dl className="ops-report">
            <div>
              <dt>Pesanan dibuat</dt>
              <dd>{report.orders}</dd>
            </div>
            <div>
              <dt>Selesai</dt>
              <dd>{report.completed}</dd>
            </div>
            <div>
              <dt>Dibatalkan</dt>
              <dd>{report.cancelled}</dd>
            </div>
            <div>
              <dt>QRIS</dt>
              <dd>{rupiah(report.qris)}</dd>
            </div>
            <div>
              <dt>Transfer bank</dt>
              <dd>{rupiah(report.bankTransfer)}</dd>
            </div>
            <div className="ops-total">
              <dt>Dana masuk bruto</dt>
              <dd>{rupiah(report.gross)}</dd>
            </div>
            <div>
              <dt>Dana dikembalikan</dt>
              <dd>{rupiah(report.refunded)}</dd>
            </div>
            <div>
              <dt>Kasus terbuka di akhir hari</dt>
              <dd>{report.openCases}</dd>
            </div>
          </dl>
          <p className="ops-hint">
            Status terkini untuk pesanan yang dibuat pada tanggal itu. Dana masuk termasuk kelebihan bayar.
            Pengembalian dihitung saat dikonfirmasi.
          </p>
        </>
      ) : (
        <p role="status">{date ? 'Membaca laporan…' : 'Pilih tanggal laporan.'}</p>
      )}
    </>
  )
}

function Filter({ apply }: { apply: (filters: Filters) => void }) {
  return (
    <details className="ops-filter">
      <summary>Filter pesanan</summary>
      <form
        className="fields"
        onSubmit={(event) => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          apply(Object.fromEntries([...fields].filter(([, value]) => value !== '')) as Filters)
        }}
        onReset={() => apply({})}
      >
        <label>
          Nomor pesanan
          <input name="number" maxLength={24} autoComplete="off" placeholder="BR-…" />
        </label>
        <label>
          Tanggal layanan
          <input type="date" name="date" />
        </label>
        <label>
          Tahap pesanan
          <select name="status">
            <option value="">Semua yang aktif</option>
            {Object.entries(stages)
              .filter(([code]) => code !== 'AWAITING_PAYMENT')
              .map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
          </select>
        </label>
        <label>
          Layanan
          <select name="mode">
            <option value="">Semua layanan</option>
            <option value="PICKUP">Ambil sendiri</option>
            <option value="DELIVERY">Antar</option>
          </select>
        </label>
        <div className="ops-buttons">
          <button className="button" type="submit">
            Terapkan
          </button>
          <button className="back" type="reset">
            Hapus filter
          </button>
        </div>
      </form>
    </details>
  )
}

function Queue({
  kitchen,
  access,
  busy,
  setBusy,
}: {
  kitchen: boolean
  access: Access
  busy: boolean
  setBusy: (busy: boolean) => void
}) {
  const [filters, setFilters] = useState<Filters>({})
  const [page, setPage] = useState<Output<'tickets'> | Output<'staffOrders'>>()
  const [revision, reload] = useState(0)
  const [error, setError] = useState('')
  const [connection, setConnection] = useState('')
  const [notice, setNotice] = useState('')
  const last = useRef({ fingerprint: '', key: '' })
  const refresh = () => {
    setPage(undefined)
    setError('')
    reload((r) => r + 1)
  }
  function apply(next: Filters) {
    setFilters(next)
    setNotice('')
    refresh()
  }
  useEffect(() => {
    if (busy) return
    return watchOrders(
      apiBase + '/staff/events',
      async () => (kitchen ? request('tickets', filters) : request('staffOrders', filters)),
      (result) => {
        setPage(result)
        setError('')
        return result.items
      },
      (e) => {
        setPage(undefined)
        setError(message(e))
      },
      setConnection,
    )
  }, [kitchen, filters, revision, busy])
  const submit: Submit = async (row, change) => {
    if (busy || access.busy) return
    setBusy(true)
    setNotice('')
    const fingerprint = JSON.stringify([row.id, row.version, change])
    if (last.current.fingerprint !== fingerprint) last.current = { fingerprint, key: requestKey() }
    try {
      const result = await request(
        'transition',
        change,
        access.session,
        row.id,
        row.version,
        last.current.key,
      )
      setNotice(
        row.number +
          ' · ' +
          stages[result.fulfillmentStatus] +
          (result.fulfillmentStatus === 'CANCELLED' ? '. Pengembalian dana diajukan.' : ''),
      )
    } catch (e) {
      setNotice(
        e instanceof AccessError
          ? e.message
          : 'Hasil belum pasti. Periksa tahap terbaru sebelum mencoba lagi.',
      )
      if (e instanceof AccessError && [401, 403].includes(e.status)) await access.refresh()
    } finally {
      refresh()
      setBusy(false)
    }
  }
  return (
    <>
      <div className="ops-heading">
        <h2>{kitchen ? 'Tiket dapur' : 'Antrean pesanan'}</h2>
        <button className="back" onClick={refresh} disabled={busy}>
          Muat ulang
        </button>
      </div>
      <p className="ops-hint">
        Urut mulai persiapan · WITA · <span role="status">{busy ? 'Menyimpan…' : connection}</span>
      </p>
      <fieldset disabled={busy || access.busy} aria-label={kitchen ? 'Tiket' : 'Pesanan'}>
        {!kitchen && <Filter apply={apply} />}
        {notice && (
          <p role="status" className="ops-notice">
            {notice}
          </p>
        )}
        {error ? (
          <p role="alert" className="error">
            {error}
          </p>
        ) : !page ? (
          <p role="status">Membaca antrean…</p>
        ) : !page.items.length ? (
          <p role="status" className="ops-empty">
            {kitchen ? 'Belum ada tiket dapur.' : 'Tidak ada pesanan di antrean ini.'}
          </p>
        ) : (
          page.items.map((row) => (
            <article key={row.id + '-' + row.version} className="ops-ticket">
              <div className="ops-line">
                <h3>{row.number}</h3>
                <strong>{stages[row.fulfillmentStatus]}</strong>
              </div>
              <p>
                {row.mode === 'PICKUP' ? 'Ambil sendiri' : 'Antar'}
                {'zoneName' in row && row.zoneName ? ' ke ' + row.zoneName : ''} ·{' '}
                {day.format(new Date(row.startsAt))}, {windowLabel(row)}
              </p>
              <p>
                Mulai persiapan <b>{wita(row.prepStartAt)}</b>
              </p>
              {'onHold' in row ? (
                <>
                  <Items detail={row} />
                  {row.onHold ? (
                    <p role="status" className="ops-warning">
                      Tahan pesanan. Hubungi kasir.
                    </p>
                  ) : (
                    row.actions.map(
                      (action) =>
                        action in kitchenActions && (
                          <button
                            className="button"
                            key={action}
                            onClick={() => submit(row, { action: action as keyof typeof kitchenActions })}
                          >
                            {kitchenActions[action as keyof typeof kitchenActions]}
                          </button>
                        ),
                    )
                  )}
                </>
              ) : (
                <>
                  <p>
                    {rupiah(row.total)} · {payments[row.paymentStatus]}
                  </p>
                  {row.attention && (
                    <p className="ops-warning">
                      {row.attention === 'ESCALATED'
                        ? 'Menunggu 5 menit. Hubungi penanggung jawab.'
                        : 'Menunggu 3 menit. Segera putuskan.'}
                    </p>
                  )}
                  {row.paymentStatus === 'REVIEW' && (
                    <p className="ops-warning">
                      Tahan pesanan. Hubungi pemilik
                      {row.fulfillmentStatus === 'OUT_FOR_DELIVERY' ? ' dan kurir' : ''}.
                    </p>
                  )}
                  <Cashier row={row} submit={submit} />
                </>
              )}
            </article>
          ))
        )}
        <div className="access-actions">
          {filters.cursor && (
            <button
              className="back"
              onClick={() => {
                const { cursor, ...first } = filters
                apply(first)
              }}
            >
              Kembali ke awal
            </button>
          )}
          {page?.nextCursor && (
            <button className="back" onClick={() => apply({ ...filters, cursor: page.nextCursor! })}>
              Berikutnya
            </button>
          )}
        </div>
      </fieldset>
    </>
  )
}

function Items({ detail }: { detail: Detail | Ticket }) {
  return (
    <div className="ops-items">
      <ul>
        {detail.items.map((item, index) => (
          <li key={index}>
            <b>
              {item.qty} × {item.name}
            </b>{' '}
            · {item.sizeCm} cm
            {item.options.length > 0 && <p>{item.options.join(', ')}</p>}
          </li>
        ))}
      </ul>
      {detail.kitchenNote && (
        <p>
          <b>Catatan dapur</b> · {detail.kitchenNote}
        </p>
      )}
    </div>
  )
}

function Cashier({ row, submit }: { row: Row; submit: Submit }) {
  const [detail, setDetail] = useState<Detail>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  async function toggle() {
    if (detail) {
      setDetail(undefined)
      return
    }
    setLoading(true)
    setError('')
    try {
      const current = await request('staffOrder', undefined, undefined, row.id)
      if (current.version !== row.version) setError('Pesanan berubah. Muat ulang antrean.')
      else setDetail(current)
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }
  const can = (action: Change['action']) => !!detail?.actions.includes(action)
  const cancel = can('REJECT') ? 'REJECT' : 'CANCEL'
  return (
    <>
      <button className="back" disabled={loading} onClick={toggle} aria-expanded={!!detail}>
        {loading ? 'Membuka…' : detail ? 'Tutup rincian' : 'Lihat rincian'}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {detail && (
        <>
          <Items detail={detail} />
          {detail.contact && (
            <div className="ops-contact">
              <b>{detail.contact.name}</b> ·{' '}
              <a href={'tel:' + detail.contact.phone}>{detail.contact.phone}</a>
              {detail.contact.address && <p>{detail.contact.address}</p>}
              {detail.contact.note && <p>Pesan pelanggan · {detail.contact.note}</p>}
            </div>
          )}
          {detail.courier && <p>Kurir · {detail.courier}</p>}
          {can('ACCEPT') && (
            <form
              className="fields"
              onSubmit={(event) => {
                event.preventDefault()
                const note = String(new FormData(event.currentTarget).get('kitchenNote')).trim()
                void submit(row, { action: 'ACCEPT', ...(note && { kitchenNote: note }) })
              }}
            >
              <label>
                Catatan dapur (opsional)
                <input name="kitchenNote" autoComplete="off" maxLength={140} />
                <small>Hanya instruksi masak. Hindari angka, nama dan kontak.</small>
              </label>
              <button className="button">Terima pesanan</button>
            </form>
          )}
          {can('DISPATCH') && (
            <form
              className="fields"
              onSubmit={(event) => {
                event.preventDefault()
                void submit(row, {
                  action: 'DISPATCH',
                  courier: String(new FormData(event.currentTarget).get('courier')),
                })
              }}
            >
              <label>
                Nama kurir
                <input name="courier" autoComplete="off" required minLength={2} maxLength={80} />
              </label>
              <button className="button">Berangkatkan kurir</button>
            </form>
          )}
          {can('READY_FOR_PICKUP') && (
            <button className="button" onClick={() => submit(row, { action: 'READY_FOR_PICKUP' })}>
              Siap diambil
            </button>
          )}
          {can('COMPLETE') && (
            <form
              className="fields"
              onSubmit={(event) => {
                event.preventDefault()
                void submit(row, { action: 'COMPLETE' })
              }}
            >
              <label className="access-check">
                <input required type="checkbox" />
                Sudah diserahkan ke pelanggan
              </label>
              <button className="button">Selesaikan pesanan</button>
            </form>
          )}
          {can(cancel) && (
            <details className="ops-cancel">
              <summary>{cancel === 'REJECT' ? 'Tolak pesanan' : 'Batalkan pesanan'}</summary>
              <form
                className="fields"
                onSubmit={(event) => {
                  event.preventDefault()
                  const reason = new FormData(event.currentTarget).get('reason') as keyof typeof reasons
                  void submit(row, { action: cancel, reason })
                }}
              >
                <label>
                  Alasan
                  <select name="reason" required defaultValue="">
                    <option value="" disabled>
                      Pilih alasan
                    </option>
                    {Object.entries(reasons).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="access-check">
                  <input type="checkbox" required />
                  Hentikan pesanan dan ajukan pengembalian penuh
                </label>
                <button className="button dark">Konfirmasi dan ajukan pengembalian</button>
              </form>
            </details>
          )}
        </>
      )}
    </>
  )
}
