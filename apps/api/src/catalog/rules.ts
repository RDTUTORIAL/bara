import type { Choice } from '../access/catalog-contracts.js'
import { fail } from '../access/http.js'

type Product = {
  slug: string
  active: boolean
  limit: number
  variants: { sizeCm: number; price: number }[]
  options: { kind: string; code: string; price: number; available: boolean }[]
}
const invalid = (): never => fail(422, 'INVALID_OPTION', 'Periksa kembali pilihan pizzamu.')
const soldOut = (): never =>
  fail(409, 'OUT_OF_STOCK', 'Pizza atau bahan pilihanmu habis. Periksa keranjangmu.')

function normalize(item: Choice): Choice {
  if (item.slug === 'racik') {
    const { base, cheese, toppings } = item.recipe
    return {
      slug: item.slug,
      sizeCm: item.sizeCm,
      recipe: { base, cheese, toppings: [...toppings].sort() },
      qty: item.qty,
    }
  }
  return { slug: item.slug, sizeCm: item.sizeCm, extras: [...item.extras].sort(), qty: item.qty }
}

export function priceItems(products: Product[], items: Choice[]) {
  const combined = new Map<string, Choice>()
  const counts = new Map<string, number>()
  for (const raw of items) {
    const item = normalize(raw)
    const key = JSON.stringify({ ...item, qty: 1 })
    item.qty += combined.get(key)?.qty ?? 0
    if (item.qty > 99) invalid()
    combined.set(key, item)
    counts.set(item.slug, (counts.get(item.slug) ?? 0) + raw.qty)
  }
  return [...combined.values()].map((item) => {
    const product = products.find((p) => p.slug === item.slug) ?? invalid()
    if (!product.active || counts.get(item.slug)! > product.limit) soldOut()
    let unitPrice = product.variants.find((v) => v.sizeCm === item.sizeCm)?.price ?? invalid()
    function add(kind: string, code: string) {
      const option = product.options.find((o) => o.kind === kind && o.code === code) ?? invalid()
      if (!option.available) soldOut()
      unitPrice += option.price
    }
    if (item.slug === 'racik') {
      add('base', item.recipe.base)
      add('cheese', item.recipe.cheese)
      for (const code of item.recipe.toppings) add('topping', code)
    } else for (const code of item.extras) add('extra', code)
    return { ...item, unitPrice, lineTotal: item.qty * unitPrice }
  })
}

const minute = 60000
const hour = 60 * minute
// Asia/Makassar uses UTC+8. Only derive the business day here, never use the host's local time.
export const businessDay = (now: Date) => new Date(now.getTime() + 8 * hour).toISOString().slice(0, 10)
export const midnight = (day: string) => Date.parse(day + 'T00:00:00+08:00')
type Store = { paused: boolean; opensAtMinute: number; closesAtMinute: number; prepMinutes: number }
export function isOpen(now: Date, store: Store) {
  const elapsed = now.getTime() - midnight(businessDay(now))
  return !store.paused && elapsed >= store.opensAtMinute * minute && elapsed < store.closesAtMinute * minute
}
export function schedule(
  now: Date,
  store: Store,
  hours: { startsAt: Date; capacity: number }[],
  qty: number,
  zone?: { minMinutes: number; maxMinutes: number },
) {
  if (!isOpen(now, store)) return []
  const start = midnight(businessDay(now))
  const until = start + store.closesAtMinute * minute
  const earliest = now.getTime() + 20 * minute
  const min = (store.prepMinutes + (zone?.minMinutes ?? 0)) * minute
  const max = (store.prepMinutes + (zone?.maxMinutes ?? 0)) * minute
  const slots = []
  for (let arrival = start + store.opensAtMinute * minute; arrival < until; arrival += hour) {
    const end = Math.min(arrival + hour, until)
    for (const kitchen of hours) {
      if (kitchen.capacity < qty) continue
      const from = kitchen.startsAt.getTime()
      if (from < start + store.opensAtMinute * minute) continue
      const prep = Math.max(earliest, arrival - min, from)
      if (prep >= from + hour || prep + max >= end) continue
      const startsAt = new Date(arrival).toISOString()
      slots.push({
        id: startsAt,
        startsAt,
        endsAt: new Date(end).toISOString(),
        prepStartAt: new Date(prep).toISOString(),
      })
      break
    }
  }
  return slots
}
