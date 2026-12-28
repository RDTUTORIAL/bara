import { watchOrders } from './live'
import { stages } from './fulfillment'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Output } from '../apps/api/src/access/contracts'
import { AccessError, request, requestKey, takeGuestLink, useAccess, orderStream, type Session } from './access'
import { refreshMenu, windowLabel, wita } from './Menu'
import { Prices } from './Cart'
import { rupiah } from './order'
import { Seal } from './brand'
import { Icon } from './Icons'
import './orders.css'

type Order = Output<'order'>
type Page = Output<'orders'>
const day = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Makassar',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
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
    return 'Kami sedang memeriksa transaksi. Jangan bayar lagi. Bukti ini akan diperbarui otomatis.'
  if (order.fulfillmentStatus === 'COMPLETED' && order.paymentStatus !== 'PAID')
    return order.paymentStatus === 'REVIEW'
      ? 'Pesanan sudah diserahkan. Gerai sedang memeriksa dana. Jangan bayar ulang.'
      : 'Pesanan sudah diserahkan. Pembayaran telah dibalik.'
  switch (order.paymentStatus) {
    case 'PENDING':
      return (
        'Batas pembayaran pukul ' +
        wita(order.payBy) +
        ' WITA. ' +
        (order.readOnly
          ? 'Hanya pemesan yang bisa melanjutkan.'
          : order.allowedActions.includes('OPEN_PAYMENT')
            ? 'Gunakan Midtrans Sandbox dengan data uji. Tidak ada uang asli yang ditagih.'
            : 'Pembayaran belum tersedia. Pesanan uji akan batal otomatis.')
      )
    case 'PAID':
      if (order.fulfillmentStatus === 'READY_FOR_PICKUP')
        return 'Tunjukkan nomor pesanan ini saat mengambil pizza di BARA.'
      return order.fulfillmentStatus === 'AWAITING_ACCEPTANCE'
        ? 'Lunas di Midtrans Sandbox. Pesanan menunggu konfirmasi gerai.'
        : 'Lunas di Midtrans Sandbox.'
    case 'REVIEW':
      return (
        (order.fulfillmentStatus === 'CANCELLED' ? 'Pesanan dibatalkan. ' : 'Pesanan ditahan sementara. ') +
        'Gerai sedang memeriksa dana. Jangan bayar ulang.'
      )
    case 'REFUND_PENDING':
      return 'Pesanan dibatalkan. Simpan nomor pesanan ini sampai pengembalian terkonfirmasi.'
    case 'REFUNDED':
      return 'Pesanan dibatalkan. Pengembalian penuh sudah dikonfirmasi.'
    default:
      return 'Kuota pizza sudah dilepas. Jika pembayaran masuk, gerai akan memeriksa dan mengembalikan dana.'
  }
}

function Pay({ id, session }: { id: string; session: Session }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef('')
  async function pay() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      key.current ||= requestKey()
      const { redirectUrl } = await request('paymentSession', undefined, session, id, undefined, key.current)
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
    <div className="pay-action">
      <button type="button" className="button" disabled={busy} onClick={() => void pay()}>
        {busy ? 'Membuka Midtrans…' : 'Lanjutkan pembayaran'}
      </button>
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
  return (
    <article className="order-grid">
      <div>
        <strong className="order-number">{order.number}</strong>
        {order.readOnly && <span className="order-read">Hanya baca</span>}
        <h1 className="page-title" aria-live="polite">
          {status(order)}
        </h1>
        <p className="orders-note">{paymentNote(order)}</p>
        <p className="orders-note" role="status">
          {connection}
        </p>
        {(connection === 'Koneksi terputus' || connection === 'Pembaruan berkala') && (
          <>
            {lastUpdate}
            {retry}
          </>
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
        {order.allowedActions.includes('OPEN_PAYMENT') && <Pay key={id} id={id} session={session} />}
        {order.fulfillmentStatus === 'CANCELLED' &&
          ['EXPIRED', 'FAILED', 'CANCELLED'].includes(order.paymentStatus) &&
          !order.readOnly && (
            <Link className="back" to="/#menu">
              Pesan ulang
            </Link>
          )}
        <h2>{delivery ? 'Antar ke ' + order.zoneName : 'Ambil di BARA'}</h2>
        <p>
          {day.format(new Date(order.startsAt))} · {windowLabel(order)} WITA
        </p>
        {order.contact && (
          <p className="order-address">
            {order.contact.name} · {order.contact.phone}
            {order.address && (
              <>
                <br />
                {order.address}
              </>
            )}
            {order.note && (
              <>
                <br />
                {order.note}
              </>
            )}
          </p>
        )}
      </div>
      <section className="order-slip">
        <div className="order-row">
          <h2>Bukti pesanan</h2>
          <Seal className="w-16 text-ember -rotate-12" />
        </div>
        <ul>
          {order.items.map((item, index) => (
            <li key={index} className="order-row">
              <div>
                <strong>
                  {item.qty} × {item.name}
                </strong>
                <small>{[item.sizeCm + ' cm', ...item.options.map((o) => o.name)].join(' · ')}</small>
                {item.qty > 1 && <small>{rupiah(item.unitPrice)} per pizza</small>}
              </div>
              <strong>{rupiah(item.unitPrice * item.qty)}</strong>
            </li>
          ))}
        </ul>
        <Prices items={[]} zone="" delivery={delivery} quote={order} />
        <ol aria-label="Riwayat status">
          {order.history.map((h) => (
            <li key={h.version}>
              <time dateTime={h.at}>{wita(h.at)} WITA</time> {events[h.reason]}
            </li>
          ))}
        </ol>
      </section>
      {order.allowedActions.length > 0 && <Actions order={order} session={session} changed={accept} />}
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
      {order.allowedActions.includes('SHARE') && (
        <>
          <button className="button outline" disabled={busy} onClick={() => void run('link')}>
            {share ? 'Buat tautan baru' : 'Buat tautan baca'}
          </button>
          {share ? (
            <div className="fields">
              <label>
                Tautan sekali pakai
                <input readOnly value={url} onFocus={(e) => e.target.select()} />
              </label>
              <small>Berlaku sampai {wita(share.expiresAt)} WITA. Tautan baru menggantikan tautan ini.</small>
              <button className="back" disabled={busy} onClick={() => void run('copy')}>
                {copied ? 'Tersalin' : 'Salin tautan'}
              </button>
            </div>
          ) : (
            <small>Penerima hanya bisa melihat bukti tanpa kontak dan alamat.</small>
          )}
        </>
      )}
      {canCancel &&
        (confirm ? (
          <div>
            <p>Batalkan pesanan dan lepaskan jatah pizza?</p>
            <button className="button" disabled={busy} onClick={() => void run('cancel')}>
              Ya, batalkan
            </button>
            <button className="back ml-4" disabled={busy} onClick={() => setConfirm(false)}>
              Kembali
            </button>
          </div>
        ) : (
          <button className="back" disabled={busy} onClick={() => setConfirm(true)}>
            Batalkan pesanan
          </button>
        ))}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
