import { motion } from 'framer-motion'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import type { Input, Output } from '../apps/api/src/access/contracts'
import { AccessError, orderStream, request, requestKey, type Access } from './access'
import { Dialog } from './Dialog'
import { inLane, lanes, shortNumber, stages, today } from './fulfillment'
import { Icon } from './Icons'
import { watchOrders } from './live'
import { productThumb, windowLabel, wita } from './Menu'
import { spring } from './motion'
import { rupiah } from './order'
import { Track } from './Track'
import './operations.css'

type Filters = Input<'staffOrders'>
type Ticket = Output<'tickets'>['items'][number]
type Row = Output<'staffOrders'>['items'][number]
type Detail = Output<'staffOrder'>
type Change = Input<'transition'>
// Resolves to a problem to show, or nothing when the order moved.
type Submit = (row: Row | Ticket, change: Change) => Promise<string | undefined>
type Thumbs = Record<string, string>

const steps = {
  ACCEPT: ['Terima', 'check'],
  PREPARE: ['Mulai siapkan', 'dough'],
  BAKE: ['Mulai panggang', 'flame'],
  PACK: ['Selesai kemas', 'bag'],
  READY_FOR_PICKUP: ['Siap diambil', 'bell'],
  DISPATCH: ['Kirim kurir', 'scooter'],
  COMPLETE: ['Sudah diserahkan', 'check'],
} as const
type Step = keyof typeof steps
const nextStep = (row: Row | Ticket) => row.actions.find((a): a is Step => a in steps)

const reasons = {
  SOLD_OUT: 'Bahan habis',
  SLOT_UNAVAILABLE: 'Waktu penuh',
  NO_COURIER: 'Tidak ada kurir',
  CUSTOMER_REQUEST: 'Diminta pelanggan',
  STORE_ISSUE: 'Kendala gerai',
}
const payments = {
  PAID: 'Lunas',
  CANCELLED: 'Dibatalkan',
  FAILED: 'Gagal bayar',
  EXPIRED: 'Waktu bayar habis',
  PENDING: 'Belum dibayar',
  REVIEW: 'Dana diperiksa',
  REFUND_PENDING: 'Proses pengembalian',
  REFUNDED: 'Dana kembali',
}
const ovenLanes = [
  { id: 'ACCEPTED', label: 'Masuk', icon: 'bell' },
  { id: 'PREPARING', label: 'Disiapkan', icon: 'dough' },
  { id: 'BAKING', label: 'Dipanggang', icon: 'flame' },
] as const
const day = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', day: 'numeric', month: 'short' })
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Makassar' })
function message(error: unknown) {
  return error instanceof AccessError ? error.message : 'Koneksi terputus. Periksa jaringan dan muat ulang.'
}

function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  return now
}

function useThumbs() {
  const [thumbs, setThumbs] = useState<Thumbs>({})
  useEffect(() => {
    let active = true
    request('catalog', undefined)
      .then(({ items }) => {
        if (active) setThumbs(Object.fromEntries(items.map((p) => [p.slug, productThumb(p.image)])))
      })
      // Photos only decorate. Orders stay readable without them.
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return thumbs
}

function Pizzas({ items, thumbs, brief = false }: { items: Row['items']; thumbs: Thumbs; brief?: boolean }) {
  const shown = brief ? items.slice(0, 3) : items
  return (
    <ul className="pizzas">
      {shown.map((item, i) => (
        <li key={i}>
          <span className="pizza-thumb">
            {thumbs[item.slug] ? (
              <img src={thumbs[item.slug]} width="256" height="256" alt="" />
            ) : (
              <Icon name="pizza" />
            )}
          </span>
          <span>
            <b>
              <i>{item.qty}×</i> {item.name}
            </b>
            <small>{[item.sizeCm + ' cm', ...(brief ? [] : item.options)].join(' · ')}</small>
          </span>
        </li>
      ))}
      {items.length > shown.length && <li className="more">+{items.length - shown.length} pizza lagi</li>}
    </ul>
  )
}

function When({ row }: { row: Row | Ticket }) {
  const date = new Date(row.startsAt)
  return (
    <span className="when">
      <Icon name={row.mode === 'PICKUP' ? 'bag' : 'scooter'} size={18} />
      <span className="sr-only">{row.mode === 'PICKUP' ? 'Ambil sendiri' : 'Antar'}</span>
      {localDay.format(date) !== today() && day.format(date) + ', '}
      {windowLabel(row)}
    </span>
  )
}

function Card({
  row,
  thumbs,
  now,
  busy,
  submit,
  open,
}: {
  row: Row | Ticket
  thumbs: Thumbs
  now: number
  busy: boolean
  submit: Submit
  open?: () => void
}) {
  const [note, setNote] = useState('')
  const step = nextStep(row)
  const kitchen = 'onHold' in row
  const left = kitchen ? 0 : Math.ceil((Date.parse(row.payBy) - now) / 60000)
  return (
    <motion.article
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', ...spring }}
      className={'ticket' + (kitchen || !row.attention ? '' : ' late')}
    >
      <div className="ticket-head">
        <h3>
          {open ? (
            <button type="button" onClick={open} aria-label={'Rincian ' + row.number}>
              {shortNumber(row.number)}
            </button>
          ) : (
            shortNumber(row.number)
          )}
        </h3>
        <When row={row} />
      </div>
      <Pizzas items={row.items} thumbs={thumbs} brief={!kitchen} />
      {kitchen ? (
        <>
          {row.kitchenNote && <p className="kitchen-note">{row.kitchenNote}</p>}
          <p className="ticket-meta">
            <Icon name="clock" size={16} /> Mulai {wita(row.prepStartAt)}
          </p>
          {row.onHold && (
            <p role="status" className="ops-warning">
              <Icon name="alert" size={18} /> Tahan. Hubungi kasir.
            </p>
          )}
        </>
      ) : (
        <>
          <p className="ticket-meta">
            <b>{rupiah(row.total)}</b>
            {row.fulfillmentStatus === 'AWAITING_PAYMENT' ? (
              <span className="pill wait">{left > 0 ? left + ' menit lagi' : 'Memeriksa'}</span>
            ) : row.paymentStatus !== 'PAID' ? (
              <span className="pill hot">{payments[row.paymentStatus]}</span>
            ) : row.fulfillmentStatus === 'AWAITING_ACCEPTANCE' || row.fulfillmentStatus === 'COMPLETED' ? (
              <span className="pill">Lunas</span>
            ) : (
              <span className="pill">{stages[row.fulfillmentStatus]}</span>
            )}
          </p>
          {row.attention && (
            <p className="ops-warning">
              <Icon name="alert" size={18} /> Menunggu lebih dari {row.attention === 'ESCALATED' ? 5 : 3} menit
            </p>
          )}
        </>
      )}
      {note && (
        <p role="alert" className="error">
          {note}
        </p>
      )}
      {step && (
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={async () => {
            if (step === 'DISPATCH') open?.()
            else setNote((await submit(row, { action: step })) ?? '')
          }}
        >
          <Icon name={steps[step][1]} size={18} />
          {steps[step][0]}
        </button>
      )}
    </motion.article>
  )
}

type Lane = { id: string; label: string; icon: Parameters<typeof Icon>[0]['name']; rows: (Row | Ticket)[] }
function Board({ columns, card }: { columns: Lane[]; card: (row: Row | Ticket) => React.ReactNode }) {
  // Phones show one lane at a time and start on the first one that has work.
  const [picked, setPicked] = useState<string>()
  const waiting = columns.filter((c) => c.rows.length)
  const current = picked ?? (waiting.find((c) => c.id !== 'pay') ?? waiting[0] ?? columns[0]).id
  return (
    <>
      <div className="lane-tabs" role="group" aria-label="Pilih tahap">
        {columns.map((c) => (
          <button key={c.id} type="button" aria-pressed={current === c.id} onClick={() => setPicked(c.id)}>
            <Icon name={c.icon} size={20} />
            {c.label}
            <b data-empty={c.rows.length ? undefined : ''}>{c.rows.length}</b>
          </button>
        ))}
      </div>
        <div className="ops-board" style={{ '--n': columns.length } as React.CSSProperties}>
          {columns.map((c) => (
            <section
              key={c.id}
              className={'lane lane-' + c.id.toLowerCase() + (current === c.id ? ' current' : '')}
              aria-label={c.label}
            >
              <h2>
                <Icon name={c.icon} size={18} />
                {c.label}
                <b>{c.rows.length}</b>
              </h2>
              {c.rows.map(card)}
              {!c.rows.length && (
                <p className="lane-empty">
                  <Icon name={c.icon} size={28} />
                  Kosong
                </p>
              )}
            </section>
          ))}
        </div>
    </>
  )
}

const views = { active: 'Aktif', COMPLETED: 'Selesai', CANCELLED: 'Batal' } as const
type View = keyof typeof views

export function Operations({ access, kitchen = false }: { access: Access; kitchen?: boolean }) {
  const thumbs = useThumbs()
  const now = useNow()
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<View>('active')
  const [filters, setFilters] = useState<Filters>({})
  const [cursor, setCursor] = useState<string>()
  const [page, setPage] = useState<Output<'tickets'> | Output<'staffOrders'>>()
  const [revision, reload] = useState(0)
  const [error, setError] = useState('')
  const [connection, setConnection] = useState('')
  const [opened, setOpened] = useState<string>()
  const last = useRef({ fingerprint: '', key: '' })
  function show(next: { view?: View; filters?: Filters; cursor?: string }) {
    if (next.view) {
      setView(next.view)
      setPage(undefined)
    }
    if (next.filters) setFilters(next.filters)
    setCursor(next.cursor)
  }
  useEffect(() => {
    if (busy) return
    const limit = view === 'active' ? '100' : '24'
    return watchOrders(
      orderStream('/staff/events'),
      async () =>
        kitchen
          ? request('tickets', { limit })
          : request('staffOrders', {
              ...filters,
              limit,
              ...(cursor && { cursor }),
              ...(view !== 'active' && { status: view }),
            }),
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
  }, [kitchen, filters, view, cursor, revision, busy])
  const submit: Submit = async (row, change) => {
    if (busy || access.busy) return
    setBusy(true)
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
      const { fulfillmentStatus, version } = result
      // Move the card at once. The next read brings the actions of its new stage.
      setPage(
        (old) =>
          old &&
          ({
            ...old,
            items: old.items.map((item) =>
              item.id === row.id ? { ...item, fulfillmentStatus, version, actions: [] } : item,
            ),
          } as typeof old),
      )
      access.setNotice(shortNumber(row.number) + ' · ' + stages[fulfillmentStatus])
    } catch (e) {
      if (e instanceof AccessError && [401, 403].includes(e.status)) await access.refresh()
      return e instanceof AccessError ? e.message : 'Hasil belum pasti. Periksa tahap terbaru dulu.'
    } finally {
      setBusy(false)
    }
  }
  const rows = (page?.items ?? []) as (Row | Ticket)[]
  const detail = rows.find((r): r is Row => r.id === opened && !('onHold' in r))
  const card = (row: Row | Ticket) => (
    <Card
      key={row.id}
      row={row}
      thumbs={thumbs}
      now={now}
      busy={busy || access.busy}
      submit={submit}
      open={kitchen ? undefined : () => setOpened(row.id)}
    />
  )
  const columns: Lane[] = kitchen
    ? ovenLanes.map((lane) => ({ ...lane, rows: rows.filter((r) => r.fulfillmentStatus === lane.id) }))
    : lanes.map((lane) => ({ ...lane, rows: rows.filter((r) => inLane(lane, r.fulfillmentStatus)) }))
  return (
    <section className="operations" aria-label="Operasional gerai" aria-busy={busy}>
      <div className="dash-head">
        <h1>{kitchen ? 'Dapur' : 'Pesanan'}</h1>
        <div className="live-state">
          <span role="status" className={connection === 'Terhubung langsung' ? 'on' : ''}>
            {connection}
          </span>
          <button type="button" className="back" onClick={() => reload((r) => r + 1)} disabled={busy}>
            Muat ulang
          </button>
        </div>
      </div>
      {!kitchen && <Tools view={view} filters={filters} show={show} />}
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : !page ? (
        <p role="status">Membaca pesanan…</p>
      ) : kitchen || view === 'active' ? (
        <Board columns={columns} card={card} />
      ) : rows.length ? (
        <div className="done-grid">{rows.map(card)}</div>
      ) : (
        <p role="status" className="lane-empty">
          <Icon name="orders" size={32} />
          Tidak ada pesanan di sini.
        </p>
      )}
      <div className="access-actions">
        {cursor && (
          <button type="button" className="back" onClick={() => show({})}>
            Kembali ke awal
          </button>
        )}
        {page?.nextCursor && !kitchen && (
          <button type="button" className="back" onClick={() => show({ cursor: page.nextCursor! })}>
            Berikutnya
          </button>
        )}
      </div>
      {detail && (
        <Sheet
          key={detail.id}
          row={detail}
          thumbs={thumbs}
          busy={busy || access.busy}
          close={() => setOpened(undefined)}
          submit={submit}
        />
      )}
    </section>
  )
}

function Tools({
  view,
  filters,
  show,
}: {
  view: View
  filters: Filters
  show: (next: { view?: View; filters?: Filters }) => void
}) {
  const [text, setText] = useState('')
  const typed = useRef(false)
  useEffect(() => {
    if (!typed.current) return
    const timer = setTimeout(() => {
      const { number, ...rest } = filters
      const next = text.toUpperCase().replace(/[^A-Z0-9-]/g, '')
      if (next !== (number ?? '')) show({ filters: { ...rest, ...(next && { number: next }) } })
    }, 300)
    return () => clearTimeout(timer)
  }, [text])
  return (
    <div className="ops-tools">
      <div className="segments" role="group" aria-label="Status pesanan">
        {Object.entries(views).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => show({ view: id as View })}>
            {label}
          </button>
        ))}
      </div>
      <div className="segments" role="group" aria-label="Cara terima">
        {(
          [
            ['', 'Semua'],
            ['PICKUP', 'Ambil', 'bag'],
            ['DELIVERY', 'Antar', 'scooter'],
          ] as const
        ).map(([mode, label, icon]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={(filters.mode ?? '') === mode}
            onClick={() => {
              const { mode: _, ...rest } = filters
              show({ filters: { ...rest, ...(mode && { mode }) } })
            }}
          >
            {icon && <Icon name={icon} size={18} />}
            {label}
          </button>
        ))}
      </div>
      {view !== 'active' && (
        <label>
          <span className="sr-only">Tanggal layanan</span>
          <input
            type="date"
            value={filters.date ?? ''}
            onChange={(e) => {
              const { date: _, ...rest } = filters
              show({ filters: { ...rest, ...(e.target.value && { date: e.target.value }) } })
            }}
          />
        </label>
      )}
      <label className="ops-search">
        <span className="sr-only">Cari nomor pesanan</span>
        <Icon name="search" size={18} />
        <input
          type="search"
          value={text}
          maxLength={24}
          autoComplete="off"
          placeholder="Cari nomor"
          onChange={(e) => {
            typed.current = true
            setText(e.target.value)
          }}
        />
      </label>
    </div>
  )
}

const whatsapp = (phone: string) => 'https://wa.me/' + phone.replace(/\D/g, '').replace(/^0/, '62')

function Sheet({
  row,
  thumbs,
  busy,
  close,
  submit,
}: {
  row: Row
  thumbs: Thumbs
  busy: boolean
  close: () => void
  submit: Submit
}) {
  const [detail, setDetail] = useState<Detail>()
  const [error, setError] = useState('')
  const [stopping, setStopping] = useState(false)
  useEffect(() => {
    let active = true
    request('staffOrder', undefined, undefined, row.id)
      .then((next) => {
        if (!active) return
        setDetail(next)
        setError('')
      })
      .catch((e) => {
        if (active) setError(message(e))
      })
    return () => {
      active = false
    }
  }, [row.id, row.version])
  const step = nextStep(row)
  const stop = (['REJECT', 'CANCEL'] as const).find((a) => row.actions.includes(a))
  async function send(change: Change) {
    const problem = await submit(row, change)
    if (problem) setError(problem)
    else close()
  }
  const form = (read: (data: FormData) => Change) => (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(read(new FormData(event.currentTarget)))
  }
  const contact = detail?.contact
  return (
    <Dialog title={shortNumber(row.number)} close={close} side>
      <p className="sheet-number">{row.number}</p>
      {row.fulfillmentStatus === 'CANCELLED' ? (
        <p className="pill hot">
          {stages.CANCELLED} · {payments[row.paymentStatus]}
        </p>
      ) : (
        <Track stage={row.fulfillmentStatus} delivery={row.mode === 'DELIVERY'} />
      )}
      {row.paymentStatus === 'REVIEW' && (
        <p className="ops-warning">
          <Icon name="alert" size={18} /> Tahan pesanan. Dana sedang diperiksa.
        </p>
      )}
      <Pizzas items={row.items} thumbs={thumbs} />
      {detail?.kitchenNote && <p className="kitchen-note">{detail.kitchenNote}</p>}
      <p className="sheet-total">
        <When row={row} />
        <b>{rupiah(row.total)}</b>
      </p>
      {contact && (
        <div className="contact">
          <b>{contact.name}</b>
          {contact.address && (
            <p>
              {contact.address}
              {row.zoneName && ', ' + row.zoneName}
            </p>
          )}
          {contact.note && <p>“{contact.note}”</p>}
          <div>
            <a className="button outline" href={'tel:' + contact.phone}>
              <Icon name="phone" size={18} />
              {contact.phone}
            </a>
            <a className="button outline" href={whatsapp(contact.phone)} target="_blank" rel="noreferrer">
              <Icon name="chat" size={18} />
              WhatsApp
            </a>
          </div>
        </div>
      )}
      {detail?.courier && (
        <p className="ticket-meta">
          <Icon name="scooter" size={18} /> {detail.courier}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!stopping && step && (
        <form
          className="fields"
          onSubmit={form((data) => {
            if (step === 'DISPATCH') return { action: step, courier: String(data.get('courier')) }
            const note = String(data.get('kitchenNote') ?? '').trim()
            if (step === 'ACCEPT') return { action: step, ...(note && { kitchenNote: note }) }
            return { action: step }
          })}
        >
          {step === 'ACCEPT' && (
            <label>
              Catatan dapur
              <input name="kitchenNote" autoComplete="off" maxLength={140} placeholder="Opsional, tanpa angka" />
            </label>
          )}
          {step === 'DISPATCH' && (
            <label>
              Nama kurir
              <input name="courier" autoComplete="off" required minLength={2} maxLength={80} />
            </label>
          )}
          <button className="button" disabled={busy}>
            <Icon name={steps[step][1]} size={18} />
            {steps[step][0]}
          </button>
        </form>
      )}
      {stop &&
        (stopping ? (
          <form
            className="fields"
            onSubmit={form((data) => ({ action: stop, reason: data.get('reason') as keyof typeof reasons }))}
          >
            <fieldset>
              <legend>Kenapa dibatalkan?</legend>
              <div className="chips">
                {Object.entries(reasons).map(([value, label]) => (
                  <label key={value}>
                    <input type="radio" name="reason" value={value} required />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <p>Seluruh pembayaran diajukan untuk dikembalikan.</p>
            <button className="button dark" disabled={busy}>
              {stop === 'REJECT' ? 'Ya, tolak' : 'Ya, batalkan'}
            </button>
            <button type="button" className="back" onClick={() => setStopping(false)}>
              Kembali
            </button>
          </form>
        ) : (
          <button type="button" className="back" onClick={() => setStopping(true)}>
            {stop === 'REJECT' ? 'Tolak pesanan' : 'Batalkan pesanan'}
          </button>
        ))}
    </Dialog>
  )
}
