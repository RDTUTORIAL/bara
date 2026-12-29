import { watchOrders } from './live'
import { shortNumber, stages, stepsDone, today } from './fulfillment'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import type { Output } from '../apps/api/src/access/contracts'
import { AccessError, request, requestKey, takeGuestLink, useAccess, orderStream, type Session } from './access'
import { refreshMenu, windowLabel, wita } from './Menu'
import { pizzaSrc, rupiah } from './order'
import { Icon } from './Icons'
import { Track } from './Track'
import './orders.css'

type Order = Output<'order'>
type Page = Output<'orders'>
const day = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Makassar',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Makassar' })
const titles = {
  EXPIRED: 'Waktu pembayaran habis',
  FAILED: 'Pembayaran gagal',
  CANCELLED: 'Pesanan dibatalkan',
  PENDING: 'Menunggu pembayaran',
  PAID: 'Pembayaran diterima',
  REVIEW: 'Pembayaran sedang diperiksa',
  REFUND_PENDING: 'Dana sedang dikembalikan',
  REFUNDED: 'Dana sudah dikembalikan',
}
function status(order: Page['items'][number]) {
  if (
    order.fulfillmentStatus === 'COMPLETED' ||
    (order.paymentStatus === 'PAID' && order.fulfillmentStatus !== 'AWAITING_ACCEPTANCE')
  )
    return stages[order.fulfillmentStatus]
  return titles[order.paymentStatus]
}
const events = {
  ACCEPT: stages.ACCEPTED,
  PREPARE: stages.PREPARING,
  BAKE: stages.BAKING,
  PACK: stages.PACKED,
  READY_FOR_PICKUP: stages.READY_FOR_PICKUP,
  DISPATCH: stages.OUT_FOR_DELIVERY,
  COMPLETE: stages.COMPLETED,
  REJECT: 'Gerai menolak pesanan',
  CANCEL: 'Dibatalkan gerai',
  ORDER_CREATED: 'Pesanan dibuat',
  PAYMENT_EXPIRED: 'Tenggat berakhir',
  CHANGE_PLANS: 'Dibatalkan pembeli',
  PAYMENT_VERIFIED: 'Pembayaran diterima',
  PAYMENT_REVIEW: 'Pembayaran diperiksa',
  PAYMENT_CLOSED: 'Pembayaran ditutup',
  REFUND_REQUESTED: 'Pengembalian dana diajukan',
  REFUND_CONFIRMED: 'Dana dikembalikan',
  ADDITIONAL_REFUND: 'Status kelebihan bayar diperbarui',
  PAYMENT_RESTORED: 'Pembayaran dikonfirmasi ulang',
}
function paymentNote(order: Order) {
  if (order.checkingPayment)
    return 'Kami sedang memeriksa transaksi. Jangan bayar lagi.'
  if (order.fulfillmentStatus === 'COMPLETED' && order.paymentStatus !== 'PAID')
    return order.paymentStatus === 'REVIEW'
      ? 'Pesanan sudah diserahkan. Gerai sedang memeriksa dana. Jangan bayar ulang.'
      : 'Pesanan sudah diserahkan. Pembayaran telah dibalik.'
  switch (order.paymentStatus) {
    case 'PENDING':
      return order.readOnly
        ? 'Hanya pemesan yang bisa membayar.'
        : order.allowedActions.includes('OPEN_PAYMENT')
          ? ''
          : 'Pembayaran belum tersedia. Pesanan ini akan batal otomatis.'
    case 'PAID':
      if (order.fulfillmentStatus === 'READY_FOR_PICKUP')
        return 'Tunjukkan kode ini saat mengambil pizza.'
      return ''
    case 'REVIEW':
      return (
        (order.fulfillmentStatus === 'CANCELLED' ? 'Pesanan dibatalkan. ' : 'Pesanan ditahan sementara. ') +
        'Gerai sedang memeriksa dana. Jangan bayar ulang.'
      )
    case 'REFUND_PENDING':
      return 'Simpan nomor pesanan ini sampai dana kembali.'
    case 'REFUNDED':
      return ''
    default:
      return 'Sudah terlanjur bayar? Dananya akan dikembalikan.'
  }
}

function useLeft(from: string, until: string, on: boolean) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!on) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [on])
  const left = Math.max(0, Date.parse(until) - now)
  const seconds = Math.floor(left / 1000)
  return {
    share: Math.min(1, left / (Date.parse(until) - Date.parse(from))),
    clock: Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'),
  }
}

// The ring empties until the payment deadline, then fills again as the order moves.
function Dial({ order }: { order: Order }) {
  const paying = order.allowedActions.includes('OPEN_PAYMENT')
  const { share, clock } = useLeft(order.createdAt, order.payBy, paying)
  const cancelled = order.fulfillmentStatus === 'CANCELLED'
  const ready = order.paymentStatus === 'PAID' && order.fulfillmentStatus === 'READY_FOR_PICKUP'
  const count = order.items.reduce((sum, item) => sum + item.qty, 0)
  const slug = order.items[0].slug
  return (
    <div className={'dial' + (cancelled ? ' off' : paying ? ' paying' : '')}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="96" />
        <circle
          cx="100"
          cy="100"
          r="96"
          pathLength="1"
          strokeDasharray={(cancelled ? 0 : paying ? share : stepsDone(order.fulfillmentStatus) / 5) + ' 1'}
        />
      </svg>
      <picture>
        <source media="(max-width: 899px)" srcSet={pizzaSrc(slug, 'small')} />
        <img src={pizzaSrc(slug)} width="1000" height="1000" alt="" />
      </picture>
      {count > 1 && <b className="dial-count">{count}×</b>}
      {paying && (
        <p className="dial-tag" role="timer" aria-label={'Batas bayar ' + wita(order.payBy) + ' WITA'}>
          <Icon name="clock" size={22} />
          <span aria-hidden="true">{clock}</span>
        </p>
      )}
      {ready && <p className="dial-tag pickup-code">{shortNumber(order.number)}</p>}
    </div>
  )
}

// Midtrans lists every payment method on its own page, so one button is enough here.
function Pay({ order, session }: { order: Order; session: Session }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef('')
  // Midtrans can send a paid customer back here before its own confirmation arrives.
  const returned = ['settlement', 'capture'].includes(
    new URLSearchParams(useLocation().search).get('transaction_status') ?? '',
  )
  async function pay() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      key.current ||= requestKey()
      const { redirectUrl } = await request(
        'paymentSession',
        undefined,
        session,
        order.id,
        undefined,
        key.current,
      )
      const url = new URL(redirectUrl)
      if (
        url.origin !== 'https://app.sandbox.midtrans.com' ||
        !url.pathname.startsWith('/snap/') ||
        url.username ||
        url.password
      )
        throw new AccessError('Alamat pembayaran tidak valid.')
      location.assign(url.href)
    } catch (e) {
      setError(problem(e))
      setBusy(false)
    }
  }
  return (
    <div className="pay">
      {returned && (
        <p className="pay-check" role="status">
          <span aria-hidden="true" />
          Memeriksa pembayaranmu
        </p>
      )}
      <button className={'button' + (returned ? ' outline' : '')} disabled={busy} onClick={() => void pay()}>
        {busy ? 'Membuka Midtrans…' : returned ? 'Belum bayar? Buka lagi' : 'Bayar sekarang'}
        {!busy && !returned && <Icon name="arrow" size={20} />}
      </button>
      <small>Midtrans Sandbox, bukan uang asli</small>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
function problem(error: unknown) {
  return error instanceof AccessError ? error.message : 'Koneksi terputus. Periksa jaringanmu dan coba lagi.'
}

export default function Orders() {
  const { id } = useParams()
  const { session, error, refresh } = useAccess()
  const [token, setToken] = useState(takeGuestLink)
  useEffect(() => {
    function read() {
      const next = takeGuestLink()
      if (next) setToken(next)
    }
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  return (
    <div className="shop wrap orders">
      {id ? (
        <Link className="back" to="/pesanan">
          <Icon name="arrow" size={18} className="rotate-180" />
          Semua pesanan
        </Link>
      ) : (
        <Link className="back" to="/#menu">
          <Icon name="arrow" size={18} className="rotate-180" />
          Kembali ke menu
        </Link>
      )}
      {!session ? (
        <>
          <p role="status">{error || 'Memeriksa sesi…'}</p>
          {error && (
            <button className="back" onClick={() => void refresh()}>
              Coba lagi
            </button>
          )}
        </>
      ) : (
        <div key={session.csrfToken}>
          {id ? (
            <Receipt key={id} id={id} session={session} />
          ) : token ? (
            <Redeem token={token} session={session} />
          ) : (
            <History guest={session.actor.role === 'GUEST'} />
          )}
        </div>
      )}
    </div>
  )
}

function Redeem({ token, session }: { token: string; session: Session }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    if (session.actor.role === 'CUSTOMER') {
      setError('Tautan baca khusus tamu. Buka tautan asli di jendela privat.')
      return
    }
    request('guestAccess', { token }, session)
      .then((result) => {
        if (active) navigate('/pesanan/' + result.id, { replace: true })
      })
      .catch((e) => {
        if (active) setError(problem(e))
      })
    return () => {
      active = false
    }
  }, [token, session])
  return (
    <>
      <h1 className="page-title">{error ? 'Tautan belum bisa dibuka' : 'Membuka bukti…'}</h1>
      {error && (
        <>
          <p role="alert">{error}</p>
          <a href="/pesanan" className="back">
            Riwayat pesanan
          </a>
        </>
      )}
    </>
  )
}

function History({ guest }: { guest: boolean }) {
  const [page, setPage] = useState<Page>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function load(cursor?: string) {
    setBusy(true)
    setError('')
    try {
      const next = await request('orders', cursor ? { cursor } : {})
      setPage((previous) =>
        cursor && previous ? { ...next, items: [...previous.items, ...next.items] } : next,
      )
    } catch (e) {
      setError(problem(e))
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  return (
    <>
      <h1 className="page-title">Riwayat pesanan</h1>
      <p className="orders-note">
        {guest
          ? 'Pesanan tamu hanya muncul selama sesi ini masih aktif.'
          : 'Pesanan akun dan bukti tamu yang tersedia di sesi ini.'}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {page?.items.length === 0 ? (
        <p>
          Belum ada pesanan.{' '}
          <Link className="back" to="/#menu">
            Pilih pizza →
          </Link>
        </p>
      ) : (
        <ul className="order-list">
          {page?.items.map((order) => (
            <li key={order.id}>
              <Link to={'/pesanan/' + order.id}>
                <span>
                  <strong>{order.number}</strong>
                  <small>
                    {day.format(new Date(order.createdAt))} · {wita(order.createdAt)} WITA
                  </small>
                </span>
                <span>
                  {status(order)}
                  <small>
                    {order.mode === 'PICKUP' ? 'Ambil sendiri' : 'Antar'} · {rupiah(order.total)}
                  </small>
                </span>
                <Icon name="arrow" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {busy ? (
        <p role="status">Membuka riwayat…</p>
      ) : (
        (error || page?.nextCursor) && (
          <button className="back" onClick={() => void load(page?.nextCursor ?? undefined)}>
            {error ? 'Coba lagi' : 'Pesanan sebelumnya'}
          </button>
        )
      )}
    </>
  )
}

function Receipt({ id, session }: { id: string; session: Session }) {
  const [order, setOrder] = useState<Order>()
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [connection, setConnection] = useState('')
  const [lastRead, setLastRead] = useState('')
  const retry = (
    <button
      className="back"
      onClick={() => {
        setError('')
        setRefresh((n) => n + 1)
      }}
    >
      Coba lagi
    </button>
  )
  const lastUpdate = lastRead && <p className="orders-note">Terakhir diperbarui {lastRead} WITA</p>
  function accept(data: Order) {
    setOrder((old) => (old && old.version > data.version ? old : data))
  }
  useEffect(() => {
    return watchOrders(
      orderStream('/orders/' + encodeURIComponent(id) + '/events'),
      () => request('order', undefined, undefined, id),
      (data) => {
        accept(data)
        setLastRead(wita(new Date().toISOString()))
        setError('')
        return [data]
      },
      (e) => {
        setOrder(undefined)
        setError(problem(e))
      },
      setConnection,
    )
  }, [id, refresh])
  if (error)
    return (
      <>
        <h1 className="page-title">Bukti belum tersedia</h1>
        <p role="alert">{error}</p>
        {lastUpdate}
        {retry}
      </>
    )
  if (!order) return <p role="status">Membuka bukti…</p>
  const delivery = order.mode === 'DELIVERY'
  const note = paymentNote(order)
  const stale = connection === 'Koneksi terputus'
  const startsAt = new Date(order.startsAt)
  return (
    <article className="order-view">
      <Dial order={order} />
      <div className="order-main">
        <p className="order-number">
          {order.number}
          {order.readOnly && <span className="order-read">Hanya baca</span>}
        </p>
        <h1 className="page-title" aria-live="polite">
          {status(order)}
        </h1>
        <Track stage={order.fulfillmentStatus} delivery={delivery} />
        {note && <p className="orders-note">{note}</p>}
        <p className={stale ? 'orders-note' : 'sr-only'} role="status">
          {connection}
        </p>
        {stale && (
          <div className="order-stale">
            {lastUpdate}
            {retry}
          </div>
        )}
        {order.additionalRefundStatus && (
          <p className="orders-note" role="status">
            {
              {
                REFUND_PENDING: 'Kelebihan pembayaran sedang dikembalikan.',
                REFUNDED: 'Kelebihan pembayaran sudah dikembalikan.',
                REVIEW: 'Gerai sedang memeriksa kelebihan pembayaran.',
              }[order.additionalRefundStatus]
            }
          </p>
        )}
        <section className="order-slip" aria-label="Rincian pesanan">
          <ul>
            {order.items.map((item, index) => (
              <li key={index}>
                <img src={pizzaSrc(item.slug, 'thumb')} width="256" height="256" alt="" />
                <div>
                  <b>
                    {item.qty > 1 && item.qty + '× '}
                    {item.name}
                  </b>
                  <small>{[item.sizeCm + ' cm', ...item.options.map((o) => o.name)].join(' · ')}</small>
                </div>
                <span>{rupiah(item.unitPrice * item.qty)}</span>
              </li>
            ))}
            <li>
              <span className="slip-icon">
                <Icon name={delivery ? 'scooter' : 'bag'} size={24} />
              </span>
              <div>
                <b>{delivery ? 'Antar ke ' + order.zoneName : 'Ambil di BARA'}</b>
                <small>
                  {localDay.format(startsAt) !== today() && day.format(startsAt) + ', '}
                  {windowLabel(order)} WITA
                </small>
              </div>
              <span>{order.deliveryFee ? rupiah(order.deliveryFee) : 'Gratis'}</span>
            </li>
          </ul>
          <p className="slip-total">
            Total <strong>{rupiah(order.total)}</strong>
          </p>
          {order.allowedActions.includes('OPEN_PAYMENT') && <Pay key={id} order={order} session={session} />}
          {order.fulfillmentStatus === 'CANCELLED' &&
            ['EXPIRED', 'FAILED', 'CANCELLED'].includes(order.paymentStatus) &&
            !order.readOnly && (
              <Link className="button" to="/#menu">
                Pesan lagi
              </Link>
            )}
        </section>
        <details className="order-more">
          <summary>Detail</summary>
          {order.contact && (
            <p>
              {[order.contact.name + ' · ' + order.contact.phone, order.address, order.note]
                .filter(Boolean)
                .map((line) => (
                  <span key={line}>{line}</span>
                ))}
            </p>
          )}
          <ol>
            {order.history.map((h) => (
              <li key={h.version}>
                <time dateTime={h.at}>{wita(h.at)}</time> {events[h.reason]}
              </li>
            ))}
          </ol>
        </details>
        {order.allowedActions.length > 0 && <Actions order={order} session={session} changed={accept} />}
      </div>
    </article>
  )
}

function Actions({
  order,
  session,
  changed,
}: {
  order: Order
  session: Session
  changed: (value: Order) => void
}) {
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [share, setShare] = useState<Output<'shareOrder'>>()
  const [copied, setCopied] = useState(false)
  const cancelKey = useRef('')
  const url = share ? location.origin + '/pesanan#akses=' + share.token : ''
  const canCancel = order.allowedActions.includes('CANCEL')
  async function run(action: 'cancel' | 'link' | 'copy') {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (action === 'cancel') {
        cancelKey.current ||= requestKey()
        changed(
          await request(
            'cancelOrder',
            { reason: 'CHANGE_PLANS' },
            session,
            order.id,
            undefined,
            cancelKey.current,
          ),
        )
        setConfirm(false)
        void refreshMenu()
      } else if (action === 'link') {
        setCopied(false)
        setShare(await request('shareOrder', undefined, session, order.id))
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch (e) {
      setError(action === 'copy' ? 'Pilih dan salin tautan di atas.' : problem(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="order-actions">
      {confirm ? (
        <div className="order-confirm">
          <p>Batalkan pesanan ini?</p>
          <button className="button" disabled={busy} onClick={() => void run('cancel')}>
            Ya, batalkan
          </button>
          <button className="back" disabled={busy} onClick={() => setConfirm(false)}>
            Kembali
          </button>
        </div>
      ) : (
        <div>
          {order.allowedActions.includes('SHARE') && (
            <button className="back" disabled={busy} onClick={() => void run('link')}>
              <Icon name="outside" size={18} />
              {share ? 'Tautan baru' : 'Bagikan'}
            </button>
          )}
          {canCancel && (
            <button className="back" disabled={busy} onClick={() => setConfirm(true)}>
              Batalkan pesanan
            </button>
          )}
        </div>
      )}
      {share && (
        <div className="fields">
          <label>
            Tautan sekali pakai
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <button className="button outline" disabled={busy} onClick={() => void run('copy')}>
            {copied ? 'Tersalin' : 'Salin'}
          </button>
          <small>Berlaku sampai {wita(share.expiresAt)} WITA. Kontak dan alamat tidak ikut.</small>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
