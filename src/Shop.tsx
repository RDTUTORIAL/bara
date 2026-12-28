import { useOffer, type Quote } from './useOffer'
import { useMenu, windowLabel, wita } from './Menu'
import { localAccess, request, watchSession, type Address } from './access'
import { useReducedMotion } from './preference'
import { Thumbnail } from './Composition'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCart, LineInfo, Prices, Stepper, Zone } from './Cart'
import { Icon } from './Icons'
import { Seal } from './brand'
import { Button, Words, out } from './motion'
import {
  emptyForm,
  whatsapp,
  zones,
  type SummaryData,
  keyOf,
  largePrice,
  line,
  pantry,
  payments,
  pizzaSrc,
  restore,
  rupiah,
  sizes,
  times,
  validate,
  type Details,
  type Errors,
  type Line,
} from './order'

function Back() {
  return (
    <Link className="back" to="/#menu">
      <Icon name="arrow" className="rotate-180" size={18} /> Kembali ke menu
    </Link>
  )
}

export function NotFound({ receipt = false }: { receipt?: boolean }) {
  return (
    <div className="shop wrap empty">
      <img
        className="w-44 rotate-12"
        width="900"
        height="900"
        src="/img/method-slice.webp"
        alt="Potongan terakhir Margherita"
      />
      <p className="label">404</p>
      <h1 className="page-title">{receipt ? 'Bukti pesanan tak tersedia.' : 'Halaman ini tak ketemu.'}</h1>
      <p>
        {receipt
          ? 'Hanya bukti terakhir yang tersimpan di tab tempat kamu memesan. Coba buka tab itu lagi.'
          : 'Periksa kembali tautannya atau pilih pizza dari menu.'}
      </p>
      <Link className="button" to="/#menu">
        Lihat menu <Icon name="arrow" />
      </Link>
    </div>
  )
}

export function Detail() {
  const { slug = '' } = useParams()
  const { pizzas, extras, unit, available } = useMenu()
  const pizza = pizzas.find((p) => p.slug === slug)
  const [large, setLarge] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [qty, setQty] = useState(1)
  const { put } = useCart()
  const item = line(slug, large, selected, qty)
  if (!pizza) return <NotFound />
  return (
    <div className="shop wrap">
      <Back />
      <div className="detail-layout">
        <motion.img
          layoutId={'pizza-' + slug}
          src={pizzaSrc(slug)}
          width={1600}
          height={1600}
          alt={pizza.name}
          transition={{ duration: 0.72, ease: out }}
        />
        <div>
          <h1 className="page-title">
            <Words>{pizza.name}</Words>
          </h1>
          <p className="my-4">{pizza.ingredients}.</p>
          <p className="label">Dari kebun & pesisir Bali</p>
          <ul className="sources">
            {pantry
              .filter((i) => pizza.origins.includes(i.id))
              .map((i) => (
                <li key={i.id}>
                  <Icon name="pin" size={17} /> {i.name} dari {i.origin}
                </li>
              ))}
            <li>
              <Icon name="pin" size={17} /> Adonan dan mozzarella dari dapur BARA
            </li>
          </ul>
          <fieldset>
            <legend>Ukuran</legend>
            {sizes.map((label, i) => (
              <label className="choice" key={label}>
                <input type="radio" name="size" checked={large === !!i} onChange={() => setLarge(!!i)} />
                <span>{label}</span>
                <strong>
                  {i
                    ? localAccess
                      ? rupiah(unit(line(slug, true)))
                      : '+' + rupiah(largePrice)
                    : rupiah(pizza.price)}
                </strong>
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Tambahan</legend>
            {extras(slug).map((t) => (
              <label className="choice" key={t.id}>
                <input
                  type="checkbox"
                  disabled={!t.available && !selected.includes(t.id)}
                  checked={selected.includes(t.id)}
                  onChange={(e) =>
                    setSelected(e.target.checked ? [...selected, t.id] : selected.filter((id) => id !== t.id))
                  }
                />
                <span>
                  {t.name}
                  {!t.available ? ' · Habis' : ''}
                </span>
                <strong>+{rupiah(t.price)}</strong>
              </label>
            ))}
          </fieldset>
          <div className="buy">
            <Stepper name={pizza.name} qty={qty} change={setQty} />
            <Button data-add disabled={!available(item)} onClick={() => put(item)}>
              {available(item) ? 'Tambah · ' + rupiah(unit(item) * qty) : 'Pilihan habis'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

const steps = ['Data diri', 'Pengiriman', localAccess ? 'Penawaran' : 'Pembayaran']
function actionLabel(step: number, pending: boolean) {
  if (pending) return 'Memeriksa…'
  if (step === 3) return localAccess ? 'Buat pesanan dan bayar' : 'Buat pesanan'
  return localAccess && step === 2 ? 'Cek harga' : 'Lanjut'
}

type Receipt = SummaryData & { created: number }
function readReceipt(id: string): Receipt | null {
  try {
    const value = JSON.parse(sessionStorage.getItem('bara-receipt') ?? 'null')
    const items = restore(JSON.stringify(value?.items ?? []))
    if (
      value?.id !== id ||
      !items.length ||
      !/^BR-[0-9A-Z]{1,7}$/.test(id) ||
      !zones.some((z) => z.name === (value.zone ?? zones[0].name)) ||
      typeof value.delivery !== 'boolean' ||
      !Number.isFinite(value.created) ||
      !payments.includes(value.payment) ||
      !times.includes(value.time)
    )
      return null
    return { ...value, items, zone: value.zone ?? zones[0].name }
  } catch {
    return null
  }
}
let recent: Receipt | null = null

function Summary({
  items,
  delivery,
  zone,
  quote,
}: {
  items: Line[]
  delivery: boolean
  zone: string
  quote?: Quote
}) {
  const { unit } = useMenu()
  return (
    <details data-lenis-prevent className="summary" open={matchMedia('(min-width: 900px)').matches}>
      <summary>
        Ringkasan pesanan <Icon name="down" />
      </summary>
      <ul>
        {items.map((item, i) => (
          <li key={keyOf(item)}>
            <Thumbnail item={item} />
            <div>
              <LineInfo item={item} />
              <small>
                {item.qty} × {rupiah(quote?.items[i]?.unitPrice ?? unit(item))}
              </small>
            </div>
            <strong>{rupiah(quote?.items[i]?.lineTotal ?? unit(item) * item.qty)}</strong>
          </li>
        ))}
      </ul>
      <Prices quote={quote} items={items} delivery={delivery} zone={zone} />
    </details>
  )
}

export function Checkout() {
  const { items, clear, delivery, setDelivery, zone, setZone } = useCart()
  const { zones, area, totals, store } = useMenu()
  const [saved, setSaved] = useState<Address[]>([])
  const [accountNote, setAccountNote] = useState('')
  const useSavedProfile = localAccess && new URLSearchParams(location.search).get('akun') === '1'
  const [step, setStep] = useState(1)
  const [fields, setData] = useState(emptyForm)
  const data: Details = { ...fields, delivery }
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const offer = useOffer(items, delivery, zone, step, data, move)
  const { quote, purchase } = offer
  useEffect(() => {
    if (!useSavedProfile) return
    let open = true
    let previousToken: string | undefined
    const forget = () => {
      if (!open) return
      setSaved([])
      setData(emptyForm)
      offer.back(1)
      setAccountNote('Data akun tidak tersedia. Kamu tetap bisa mengisi formulir sebagai tamu.')
    }
    const stop = watchSession(async () => {
      if (!open) return
      try {
        const { actor, csrfToken } = await request('session', undefined)
        if (!open) return
        if (actor.role !== 'CUSTOMER' || (previousToken && csrfToken !== previousToken)) {
          forget()
          open = false
          return
        }
        if (previousToken) return
        previousToken = csrfToken
        const [info, list] = await Promise.all([request('me', undefined), request('addresses', undefined)])
        const confirmed = await request('session', undefined)
        if (!open) return
        if (confirmed.csrfToken !== previousToken) {
          forget()
          open = false
          return
        }
        setData((old) => ({ ...old, name: old.name || info.name, phone: old.phone || info.phone }))
        setSaved(list.items)
      } catch {
        forget()
        open = false
      }
    })
    return () => {
      open = false
      stop()
    }
  }, [useSavedProfile])
  if (purchase.state) {
    const checking = purchase.state === 'checking' || purchase.state === 'saving'
    return (
      <div className="shop wrap empty" aria-live="polite">
        <Seal className="w-24 text-ember" />
        <h1 className="page-title">
          {checking
            ? 'Memeriksa pesanan…'
            : purchase.state === 'missing'
              ? 'Pesanan belum dibuat'
              : 'Hasil pesanan belum pasti'}
        </h1>
        {!checking && (
          <>
            <p>
              {purchase.state === 'missing'
                ? 'Penawaran tadi sudah ditutup. Keranjangmu masih tersimpan.'
                : purchase.state === 'sessionChanged'
                  ? 'Sesi sudah berubah. Periksa riwayat di akun semula sebelum memesan lagi.'
                  : 'Keranjangmu masih tersimpan. Periksa lagi sebelum memesan ulang.'}
            </p>
            {purchase.state !== 'missing' && (
              <button type="button" className="button" onClick={() => void purchase.recover()}>
                Periksa pesanan
              </button>
            )}
            {(purchase.state === 'missing' || purchase.state === 'sessionChanged') && (
              <button
                type="button"
                className="back"
                onClick={() => {
                  purchase.resume()
                  offer.back(1)
                }}
              >
                Kembali ke checkout
              </button>
            )}
            <Link className="back" to="/pesanan">
              Riwayat pesanan
            </Link>
          </>
        )}
      </div>
    )
  }
  if (!items.length && !submitting)
    return (
      <div className="shop wrap empty">
        <Seal className="w-32 text-ember" />
        <h1 className="page-title">Belum ada pizza.</h1>
        <p>Tambahkan pizza ke keranjang untuk melanjutkan pesanan.</p>
        <Link className="button" to="/#menu">
          Lihat menu <Icon name="arrow" />
        </Link>
      </div>
    )
  function change(key: keyof typeof emptyForm, value: string) {
    setData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }
  function field(key: keyof Details) {
    return {
      name: key,
      'aria-invalid': !!errors[key],
      'aria-describedby': errors[key] ? key + '-error' : undefined,
    }
  }
  function error(key: keyof Details) {
    return errors[key] ? (
      <span role="alert" id={key + '-error'} className="error">
        {errors[key]}
      </span>
    ) : null
  }
  function move(n: number) {
    setStep(n)
    setErrors({})
    requestAnimationFrame(() => {
      form.current?.querySelector('h2')?.focus({ preventScroll: true })
      if (form.current && form.current.getBoundingClientRect().top < 85)
        form.current.scrollIntoView({ block: 'start' })
    })
  }
  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting || !items.length) return
    if (offer.pending) return
    if (localAccess && step === 3) {
      void offer.submit()
      return
    }
    const invalid = validate(
      step,
      data,
      offer.options.map((o) => o.id),
    )
    setErrors(invalid)
    if (Object.keys(invalid).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
      return
    }
    if (localAccess && step === 2) {
      if (!offer.issue) void offer.submit()
      return
    }
    if (step < 3) {
      move(step + 1)
      return
    }
    setSubmitting(true)
    const id = 'BR-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase()
    recent = {
      id,
      items,
      delivery: data.delivery,
      zone,
      time: data.time,
      payment: data.payment,
      created: Date.now(),
    }
    try {
      sessionStorage.setItem('bara-receipt', JSON.stringify(recent))
    } catch {
      /* Receipt still works in this tab until reload. */
    }
    clear()
    navigate('/pesanan/' + id, { replace: true })
  }
  return (
    <div className="shop wrap">
      <Back />
      <h1 className="page-title">Pesananmu</h1>
      <div className="checkout-layout">
        <form ref={form} onSubmit={submit} noValidate>
          <ol className="checkout-steps">
            {steps.map((label, i) => (
              <li key={label} aria-current={step === i + 1 ? 'step' : undefined}>
                <button type="button" disabled={i + 1 >= step} onClick={() => offer.back(i + 1)}>
                  {i + 1}. {label}
                </button>
              </li>
            ))}
          </ol>
          <h2 tabIndex={-1}>{steps[step - 1]}</h2>
          {step === 1 ? (
            <div className="fields">
              {localAccess && (
                <div>
                  <Link className="back" to="/akun?checkout=1">
                    Gunakan data akun
                  </Link>
                  <p role="status">{accountNote || 'Tanpa akun pun kamu bisa langsung memesan.'}</p>
                </div>
              )}
              <label>
                Nama lengkap
                <input
                  {...field('name')}
                  required
                  autoComplete="name"
                  maxLength={80}
                  value={data.name}
                  onChange={(e) => change('name', e.target.value)}
                />
                {error('name')}
              </label>
              <label>
                No. HP
                <input
                  {...field('phone')}
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  maxLength={20}
                  placeholder="0812 3456 7890"
                  value={data.phone}
                  onChange={(e) => change('phone', e.target.value)}
                />
                {error('phone')}
              </label>
            </div>
          ) : step === 2 ? (
            <div className="fields">
              <fieldset>
                <legend className="sr-only">Cara menerima pesanan</legend>
                {[true, false].map((delivery) => (
                  <label key={String(delivery)} className="choice">
                    <input
                      type="radio"
                      name="delivery"
                      checked={delivery === data.delivery}
                      onChange={() => setDelivery(delivery)}
                    />
                    <span>{delivery ? 'Antar' : 'Ambil sendiri'}</span>
                    <strong>
                      {delivery
                        ? area(zone)
                          ? rupiah(totals(items, true, zone).fee)
                          : 'Pilih area'
                        : 'Gratis'}
                    </strong>
                  </label>
                ))}
              </fieldset>
              {data.delivery && saved.length > 0 && (
                <label>
                  Alamat tersimpan
                  <select
                    name="saved"
                    value={
                      saved.find((item) => item.address === data.address && item.zone === area(zone)?.code)
                        ?.id ?? ''
                    }
                    onChange={(event) => {
                      const item = saved.find((item) => item.id === event.target.value)
                      const selected = zones.find((z) => z.code === item?.zone)
                      if (item && !selected) return
                      if (selected) setZone(selected.name)
                      change('address', item?.address ?? '')
                    }}
                  >
                    <option value="">Isi sendiri</option>
                    {saved.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                        disabled={!zones.some((z) => z.code === item.zone)}
                      >
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {data.delivery && <Zone />}
              {data.delivery ? (
                <label>
                  Alamat lengkap
                  <textarea
                    data-lenis-prevent
                    {...field('address')}
                    autoComplete="street-address"
                    required
                    rows={3}
                    maxLength={300}
                    value={data.address}
                    onChange={(e) => change('address', e.target.value)}
                  />
                  {error('address')}
                </label>
              ) : (
                <p>Ambil di BARA · Canggu, Bali</p>
              )}
              <label>
                Waktu {data.delivery ? 'pengantaran' : 'pengambilan'} (WITA)
                <select
                  {...field('time')}
                  required
                  value={offer.options.some((o) => o.id === data.time) ? data.time : ''}
                  onChange={(e) => change('time', e.target.value)}
                >
                  <option value="" disabled>
                    Pilih waktu
                  </option>
                  {offer.options.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                {error('time')}
                <small className="desc">
                  {localAccess
                    ? 'Waktu tiba atau siap diambil hari ini. Untuk “Segera”, waktu muncul setelah harga dicek.'
                    : 'Di luar jam buka, “Segera” berarti saat tungku buka pukul 16.00 WITA.'}
                </small>
              </label>
              {offer.issue && (
                <div role="status">
                  {offer.issue}{' '}
                  <button type="button" className="back" onClick={offer.retry}>
                    Muat ulang
                  </button>
                </div>
              )}
            </div>
          ) : localAccess ? (
            quote && (
              <div className="fields quote-review">
                <p>
                  {delivery ? 'Antar ke ' + data.address + ', ' + zone : 'Ambil di BARA'}
                  <br />
                  {windowLabel(quote.fulfillment)} WITA
                </p>
                <div>
                  <small>{delivery ? 'Total termasuk ongkir' : 'Total · Ambil sendiri gratis'}</small>
                  <strong data-quote-total>{rupiah(quote.total)}</strong>
                </div>
                <p>Berlaku sampai {wita(quote.expiresAt)} WITA. Stok belum ditahan.</p>
              </div>
            )
          ) : (
            <div className="fields">
              <fieldset>
                <legend className="sr-only">Metode pembayaran</legend>
                {payments.map((method) => (
                  <label className="choice" key={method}>
                    <input
                      {...field('payment')}
                      type="radio"
                      required
                      checked={method === data.payment}
                      onChange={() => change('payment', method)}
                    />
                    {method}
                  </label>
                ))}
                {error('payment')}
              </fieldset>
              <p>
                {data.delivery ? 'Antar ke ' + data.address + ', ' + zone : 'Ambil di BARA'} · {data.time}
              </p>
            </div>
          )}
          <p className="desc my-5">
            {localAccess
              ? step === 3
                ? store?.paymentMethods.includes('SNAP')
                ? 'Pilih QRIS atau transfer bank di langkah berikutnya. Midtrans Sandbox, tanpa uang asli.'
                : 'Pesanan uji akan disimpan. Stok ditahan 15 menit. Pembayaran belum aktif.'
                : 'Gunakan data contoh. Pesanan uji tidak ditagih atau diantar.'
              : 'Ini pesanan latihan. Pakai data contoh, ya. Kami tidak akan menagih atau mengantar pizza.'}
          </p>
          {offer.message && (
            <p role="alert" className="error mb-4">
              {offer.message}
            </p>
          )}
          <div className="form-controls">
            {step > 1 && (
              <button type="button" className="back" onClick={() => offer.back(step - 1)}>
                <Icon name="arrow" size={18} className="rotate-180" /> Kembali
              </button>
            )}
            <Button type="submit" disabled={submitting || offer.pending || (step === 2 && !!offer.issue)}>
              {actionLabel(step, offer.pending)}
              <Icon name="arrow" />
            </Button>
          </div>
        </form>
        <Summary quote={quote} items={items} delivery={data.delivery} zone={zone} />
      </div>
    </div>
  )
}

export function Confirmation() {
  const { id = '' } = useParams()
  const receipt = recent?.id === id ? recent : readReceipt(id)
  const created = receipt?.created
  const [now, setNow] = useState(Date.now)
  const reduced = useReducedMotion()
  const stage = created ? Math.min(3, Math.max(0, Math.floor((now - created) / 3500))) : 0
  useEffect(() => {
    if (!created || stage === 3) return
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(10, created + 3500 * (stage + 1) - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [created, stage])
  if (!receipt) return <NotFound receipt />
  return (
    <div className="shop wrap checkout-layout">
      <div className="receipt">
        <motion.div
          className="received"
          initial={{ scale: reduced ? 1 : 1.65, rotate: reduced ? 0 : 12, opacity: 0 }}
          animate={{ scale: reduced ? 1 : [1.65, 0.94, 1], rotate: reduced ? 0 : -8, opacity: 1 }}
          transition={{ duration: 0.62, ease: out }}
        >
          <Seal className="w-24" />
          <h1>Pesanan diterima</h1>
        </motion.div>
        <p className="label">Simulasi · {receipt.id}</p>
        <p>
          {receipt.delivery ? 'Diantar ke ' + receipt.zone : 'Ambil sendiri'} · {receipt.time} ·{' '}
          {receipt.payment}
        </p>
        <ol className="tracker" data-stage={stage} aria-label="Status pesanan" aria-live="polite">
          {['Diterima', 'Dipanggang', 'Dikemas', receipt.delivery ? 'Diantar' : 'Siap diambil'].map(
            (label, i) => (
              <li
                className={i <= stage ? 'reached' : ''}
                aria-current={stage === i ? 'step' : undefined}
                key={label}
              >
                <motion.span animate={{ scale: reduced || stage !== i ? 1 : [1, 1.18, 1] }}>
                  {i <= stage ? <Icon name="check" size={17} /> : i + 1}
                </motion.span>
                {label}
              </li>
            ),
          )}
        </ol>
        <a href={whatsapp(receipt)} className="button whatsapp" rel="noopener noreferrer" target="_blank">
          <Icon name="chat" /> Kirim ke WhatsApp
        </a>
        <p className="desc">Nomor contoh. Cek isi pesan sebelum mengirim.</p>
        <Back />
      </div>
      <Summary items={receipt.items} delivery={receipt.delivery} zone={receipt.zone} />
    </div>
  )
}
