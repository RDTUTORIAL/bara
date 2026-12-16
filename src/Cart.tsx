import { localAccess } from './access'
import { useMenu } from './Menu'
import { useReducedMotion } from './preference'
import { Thumbnail } from './Composition'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  add,
  subtractOrdered,
  keyOf,
  maxQuantity,
  lineName,
  lineImage,
  lineDetails,
  restore,
  rupiah,
  type Line,
} from './order'
import { Button, inOut, out, usePageScroll } from './motion'
import { Icon } from './Icons'
import { Seal } from './brand'
import './shop.css'

const storageKey = 'bara-cart-v1'
function readCart() {
  try {
    return restore(localStorage.getItem(storageKey))
  } catch {
    return undefined
  }
}
const CartContext = createContext<{
  zone: string
  setZone: (name: string) => void
  delivery: boolean
  setDelivery: (value: boolean) => void
  items: Line[]
  open: boolean
  show: (open: boolean) => void
  put: (item: Line, source?: HTMLElement | null) => void
  complete: (lines: Line[]) => void
  clear: () => void
}>(null!)
export const useCart = () => useContext(CartContext)

type Flight = { image: string; x: number; y: number; size: number; dx: number; dy: number }
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(() => readCart() ?? [])
  const latest = useRef(items)
  const memoryOnly = useRef(false)
  const { zones, available } = useMenu()
  const [zone, setZone] = useState(zones[0]?.name ?? '')
  const [delivery, setDelivery] = useState(true)
  const [open, show] = useState(false)
  const [flight, setFlight] = useState<Flight | null>(null)
  const reduced = useReducedMotion()
  usePageScroll(open)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (memoryOnly.current || (event.key !== storageKey && event.key !== null)) return
      const next = readCart()
      if (next) {
        latest.current = next
        setItems(next)
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function changeCart(change: (cart: Line[]) => Line[]) {
    // A confirmation can arrive before another tab's storage event.
    const current = memoryOnly.current ? latest.current : (readCart() ?? latest.current)
    const next = change(current)
    latest.current = next
    setItems(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      memoryOnly.current = false
    } catch {
      memoryOnly.current = true
    }
  }
  function put(item: Line, source?: HTMLElement | null) {
    if (!available(item)) return
    changeCart((current) => add(current, item))
    const target = document.querySelector('[data-cart]')?.getBoundingClientRect()
    if (source && target && !reduced) {
      const { left: x, top: y, width: size } = source.getBoundingClientRect()
      setFlight({
        image: lineImage(item, 'small'),
        x,
        y,
        size,
        dx: target.left + target.width / 2 - x - size / 2,
        dy: target.top + target.height / 2 - y - size / 2,
      })
    } else show(true)
  }
  function update(item: Line, qty: number) {
    const key = keyOf(item)
    changeCart((list) =>
      qty === 0
        ? list.filter((l) => keyOf(l) !== key)
        : list.map((l) => (keyOf(l) === key ? { ...l, qty } : l)),
    )
  }
  return (
    <CartContext.Provider
      value={{
        items,
        open,
        show,
        put,
        zone,
        setZone,
        delivery,
        setDelivery,
        complete: (lines) => {
          changeCart((current) => subtractOrdered(current, lines))
          show(false)
        },
        clear: () => {
          changeCart(() => [])
          setDelivery(true)
          setZone(zones[0]?.name ?? '')
        },
      }}
    >
      {children}
      {flight && (
        <motion.img
          className="fixed z-50 pointer-events-none"
          alt=""
          src={flight.image}
          style={{ left: flight.x, top: flight.y, width: flight.size }}
          width={1600}
          height={1600}
          initial={{ scale: 1, rotate: 0, x: 0, y: 0 }}
          animate={{ x: flight.dx, y: [0, flight.dy * 0.8 - 85, flight.dy], rotate: 156, scale: 0.055 }}
          transition={{ duration: 0.68, ease: inOut }}
          onAnimationComplete={() => {
            setFlight(null)
            show(true)
          }}
        />
      )}
      <AnimatePresence>{open && <Drawer update={update} />}</AnimatePresence>
    </CartContext.Provider>
  )
}

export function Stepper({ qty, change, name }: { qty: number; change: (qty: number) => void; name: string }) {
  return (
    <div className="stepper">
      <button
        type="button"
        className="icon-button"
        data-less
        disabled={qty === 1}
        onClick={() => change(qty - 1)}
        aria-label={'Kurangi ' + name}
      >
        <Icon name="minus" size={16} />
      </button>
      <span aria-live="polite">{qty}</span>
      <button
        type="button"
        className="icon-button"
        data-more
        disabled={qty >= maxQuantity}
        onClick={() => change(qty + 1)}
        aria-label={'Tambah jumlah ' + name}
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  )
}

export function Zone() {
  const { zone, setZone } = useCart()
  const { area, zones } = useMenu()
  const z = area(zone)
  return (
    <div className="zone-info">
      <label>
        <img src="/img/area-pin.webp" alt="" width="256" height="256" />
        Area antar{' '}
        <select name="zone" value={z ? zone : ''} onChange={(e) => setZone(e.target.value)}>
          {!z && (
            <option value="" disabled>
              Pilih area
            </option>
          )}
          {zones.map((z) => (
            <option key={z.name}>{z.name}</option>
          ))}
        </select>
      </label>
      <p aria-live="polite">
        {z
          ? rupiah(z.fee) + ' · ' + z.eta + ' menit'
          : 'Area tidak tersedia. Pilih area lain atau ambil sendiri.'}
      </p>
    </div>
  )
}
export function Prices({
  items,
  delivery = true,
  quote,
  zone,
}: {
  items: Line[]
  quote?: { subtotal: number; deliveryFee: number; total: number }
  delivery?: boolean
  zone: string
}) {
  const { totals, area } = useMenu()
  const { subtotal, fee, total } = quote
    ? { ...quote, fee: quote.deliveryFee }
    : totals(items, delivery, zone)
  const missing = delivery && !quote && !area(zone)
  return (
    <dl className="prices">
      <div>
        <dt>Subtotal</dt>
        <dd>{rupiah(subtotal)}</dd>
      </div>
      <div>
        <dt>{delivery ? 'Ongkos antar' : 'Ambil sendiri'}</dt>
        <dd>{missing ? 'Pilih area' : fee ? rupiah(fee) : 'Gratis'}</dd>
      </div>
      <div>
        <dt>Total</dt>
        <dd>{missing ? '—' : rupiah(total)}</dd>
      </div>
    </dl>
  )
}
export function LineInfo({ item }: { item: Line }) {
  return (
    <>
      <strong>{lineName(item)}</strong>
      <p className="desc">{lineDetails(item)}</p>
    </>
  )
}
const accessibleLine = (item: Line) => lineName(item) + ', ' + lineDetails(item)
function Drawer({ update }: { update: (item: Line, qty: number) => void }) {
  const { unit, available } = useMenu()
  const { items, show, delivery, zone } = useCart()
  const dialog = useRef<HTMLDialogElement>(null)
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  function go(path: string) {
    // Release native modal focus before the next route receives keyboard input.
    dialog.current?.close()
    show(false)
    navigate(path)
  }
  return (
    <motion.dialog
      data-lenis-prevent
      ref={dialog}
      aria-labelledby="cart-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      onCancel={(e) => {
        e.preventDefault()
        show(false)
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) show(false)
      }}
    >
      <motion.div
        className="drawer"
        initial={{ x: reduced ? 0 : '100%' }}
        animate={{ x: 0 }}
        exit={{ x: reduced ? 0 : '100%' }}
        transition={{ ease: out, duration: 0.45 }}
      >
        <div className="flex items-center justify-between">
          <h2 id="cart-title">Keranjang</h2>
          <button
            className="icon-button"
            data-close-cart
            aria-label="Tutup keranjang"
            onClick={() => show(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        {localAccess && (
          <button type="button" className="back self-start mb-0" onClick={() => go('/pesanan')}>
            Riwayat pesanan →
          </button>
        )}
        {!items.length ? (
          <div className="empty">
            <Seal className="w-32 text-ember -rotate-12" />
            <h3>Belum ada pizza.</h3>
            <p>Mulai dari satu Margherita?</p>
            <Button onClick={() => go('/#menu')}>
              Lihat menu <Icon name="arrow" />
            </Button>
          </div>
        ) : (
          <>
            <ul className="cart-lines">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.li
                    layout="position"
                    key={keyOf(item)}
                    exit={{ scale: reduced ? 1 : 0.9, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Thumbnail item={item} />
                    <div>
                      <LineInfo item={item} />
                      {!available(item) && <p className="error">Habis · Hapus untuk melanjutkan.</p>}
                      <Stepper qty={item.qty} change={(q) => update(item, q)} name={accessibleLine(item)} />
                    </div>
                    <div className="flex flex-col justify-between items-end">
                      <button
                        className="icon-button"
                        data-remove
                        aria-label={'Hapus ' + accessibleLine(item)}
                        onClick={() => update(item, 0)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                      <strong className="amount">{rupiah(unit(item) * item.qty)}</strong>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {delivery && <Zone />}
            <Prices items={items} delivery={delivery} zone={zone} />
            <Button disabled={items.some((i) => !available(i))} onClick={() => go('/checkout')}>
              Checkout <Icon name="arrow" />
            </Button>
          </>
        )}
      </motion.div>
    </motion.dialog>
  )
}
