const kintamani = { origin: 'Kintamani, Bangli', lon: 115.3286, lat: -8.258 }
export const pantry = [
  { id: 'tomato', name: 'Tomat', origin: 'Bedugul, Tabanan', lon: 115.167, lat: -8.283 },
  { id: 'basil', name: 'Basil', origin: 'Baturiti, Tabanan', lon: 115.1736, lat: -8.3465 },
  { id: 'chili', name: 'Cabai', origin: 'Tabanan', lon: 115.1321, lat: -8.5182 },
  { id: 'shallot', name: 'Bawang merah', ...kintamani },
  { id: 'lime', name: 'Jeruk limau', ...kintamani },
  { id: 'salt', name: 'Garam laut', origin: 'Kusamba, Klungkung', lon: 115.45, lat: -8.563 },
  { id: 'oil', name: 'Minyak kelapa', origin: 'Karangasem', lon: 115.6062, lat: -8.4487 },
  { id: 'honey', name: 'Madu', origin: 'Bali Barat', lon: 114.5464, lat: -8.2475 },
]

export type Pizza = {
  slug: string
  filters: string[]
  name: string
  price: number
  ingredients: string
  origins: string[]
  image?: string
}
export const pizzas: Pizza[] = [
  {
    slug: 'margherita',
    filters: ['Vegetarian'],
    name: 'Margherita Bedugul',
    price: 85000,
    ingredients: 'Tomat Bedugul, mozzarella rumahan, basil Baturiti, minyak zaitun',
    origins: ['tomato', 'basil'],
  },
  {
    slug: 'matah',
    filters: ['Pedas', 'Tanpa tomat'],
    name: 'Matah',
    price: 105000,
    ingredients: 'Ayam asap, sambal matah, daun jeruk, mozzarella',
    origins: ['shallot', 'chili', 'oil'],
  },
  {
    slug: 'pedas',
    filters: ['Pedas'],
    name: 'Pedas Tabanan',
    price: 110000,
    ingredients: 'Salami sapi pedas, cabai Tabanan, madu, mozzarella',
    origins: ['chili', 'honey'],
  },
  {
    slug: 'bianca',
    filters: ['Vegetarian', 'Tanpa tomat'],
    name: 'Bianca Kusamba',
    price: 90000,
    ingredients: 'Tanpa tomat: mozzarella, bawang putih, rosemary, garam Kusamba',
    origins: ['salt'],
  },
]
export const extras = [
  { id: 'keju', name: 'Mozzarella', price: 15000 },
  { id: 'basil', name: 'Basil segar', price: 5000 },
  { id: 'matah', name: 'Sambal matah', price: 10000 },
]
export const largePrice = 25000
export const sizes = ['Reguler 28 cm', 'Besar 33 cm']
export const maxQuantity = 99
export const payments = ['QRIS', 'Transfer bank', 'Bayar di tempat']
export const times = [
  'Segera',
  '16.00 – 17.00',
  '17.00 – 18.00',
  '18.00 – 19.00',
  '19.00 – 20.00',
  '20.00 – 21.00',
  '21.00 – 22.00',
  '22.00 – 23.00',
]
const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
export const rupiah = (amount: number) => idr.format(amount)
// Staff can add pizzas and photos, so names and pictures come from the latest menu read.
// Removed pizzas stay known for carts and receipts that are already open.
const known = new Map(pizzas.map((p) => [p.slug, p]))
export function learn(list: Pizza[]) {
  for (const pizza of list) known.set(pizza.slug, pizza)
}
export const pizzaBySlug = (slug: string) => known.get(slug)
const dough = '/img/method-dough-base.webp'
export function pizzaSrc(slug: string, size?: 'small' | 'thumb') {
  const pizza = known.get(slug)
  if (pizza?.image) return pizza.image + '-' + (size ?? 'full') + '.webp'
  return pizza ? '/img/' + (size ? size + '/' : '') + 'pizza-' + slug + '.webp' : dough
}

export const zones = [
  { code: 'canggu', name: 'Canggu', fee: 15000, eta: '20–30' },
  { code: 'berawa', name: 'Berawa', fee: 18000, eta: '25–35' },
  { code: 'pererenan', name: 'Pererenan', fee: 20000, eta: '25–40' },
  { code: 'seminyak', name: 'Seminyak', fee: 25000, eta: '35–50' },
  { code: 'kerobokan', name: 'Kerobokan', fee: 22000, eta: '30–45' },
  { code: 'munggu', name: 'Munggu', fee: 23000, eta: '30–45' },
]
export const area = (name?: string) => zones.find((z) => z.name === name) ?? zones[0]

// WITA is UTC+8 throughout the year. Work in seconds, independent of the browser's timezone.
export function untilOpening(now: number, opens = 960, closes = 1380) {
  const seconds = (Math.floor(now / 1000) + 8 * 3600) % 86400
  if (seconds >= opens * 60 && seconds < closes * 60) return 0
  return (opens * 60 - seconds + 86400) % 86400
}

export const bases = [
  { id: 'tomato', name: 'Tomat Bedugul', price: 0 },
  { id: 'oil', name: 'Minyak zaitun', price: 0 },
]
export const cheeses = [
  { id: 'none', name: 'Tanpa keju', price: 0 },
  { id: 'normal', name: 'Mozzarella', price: 12000 },
  { id: 'double', name: 'Keju ganda', price: 22000 },
]
export const choices = [
  { id: 'basil', name: 'Basil', price: 5000, image: 'method-basil' },
  { id: 'salami', name: 'Salami sapi', price: 15000, image: 'top-salami' },
  { id: 'chili', name: 'Cabai', price: 5000, image: 'top-chili' },
  { id: 'mushroom', name: 'Jamur', price: 8000, image: 'top-mushroom' },
  { id: 'chicken', name: 'Ayam asap', price: 12000, image: 'top-chicken' },
  { id: 'garlic', name: 'Bawang putih', price: 5000, image: 'top-garlic' },
]
export type Recipe = { base: string; cheese: string; toppings: string[] }
export const toppingLimit = 4
export const crustPrice = 65000
export const selectedToppings = (recipe: Recipe) => choices.filter((t) => recipe.toppings.includes(t.id))
function validRecipe(value: Recipe) {
  return (
    value &&
    bases.some((b) => b.id === value.base) &&
    cheeses.some((c) => c.id === value.cheese) &&
    Array.isArray(value.toppings) &&
    value.toppings.length <= toppingLimit &&
    selectedToppings(value).length === value.toppings.length
  )
}
export function custom(recipe: Recipe, qty = 1): Line {
  if (!validRecipe(recipe)) throw new Error('Pilihan pizza tidak tersedia.')
  return {
    ...line('racik', false, [], qty),
    recipe: { base: recipe.base, cheese: recipe.cheese, toppings: [...recipe.toppings].sort() },
  }
}

export function line(slug: string, large = false, extraIds: string[] = [], qty = 1) {
  return { slug, large, extras: [...extraIds].sort(), qty }
}
export type Line = ReturnType<typeof line> & { recipe?: Recipe }
export const lineName = (item: Line) => (item.recipe ? 'Pizza racikanmu' : (pizzaBySlug(item.slug)?.name ?? 'Pizza'))
export const lineImage = (item: Line, size: 'small' | 'thumb') =>
  item.recipe ? dough : pizzaSrc(item.slug, size)
export function lineDetails(item: Line) {
  const r = item.recipe
  const options = r
    ? [bases.find((b) => b.id === r.base)!, cheeses.find((c) => c.id === r.cheese)!, ...selectedToppings(r)]
    : toppings(item)
  return [sizeOf(item), ...options.map((o) => o.name)].join(' · ')
}
export const keyOf = (item: Line) =>
  JSON.stringify([
    item.slug,
    item.large,
    item.extras,
    item.recipe?.base,
    item.recipe?.cheese,
    item.recipe?.toppings,
  ])
export const toppings = (item: Line) => extras.filter((t) => item.extras.includes(t.id))
export const sizeOf = (item: Line) => sizes[Number(item.large)]
export function unit(item: Line) {
  const recipe = item.recipe
  if (recipe)
    return (
      crustPrice +
      cheeses.find((c) => c.id === recipe.cheese)!.price +
      selectedToppings(recipe).reduce((sum, t) => sum + t.price, 0)
    )
  return (
    pizzaBySlug(item.slug)!.price +
    (item.large ? largePrice : 0) +
    toppings(item).reduce((sum, t) => sum + t.price, 0)
  )
}
export function subtractOrdered(cart: Line[], confirmed: Line[]) {
  const counts = new Map(confirmed.map((item) => [keyOf(item), item.qty]))
  return cart.flatMap((item) => {
    const qty = item.qty - (counts.get(keyOf(item)) ?? 0)
    return qty > 0 ? [{ ...item, qty }] : []
  })
}

export function add(cart: Line[], item: Line) {
  const key = keyOf(item)
  const current = cart.find((l) => keyOf(l) === key)
  if (!current) return [...cart, item]
  return cart.map((l) => (l === current ? { ...l, qty: Math.min(maxQuantity, l.qty + item.qty) } : l))
}
export function totals(cart: Line[], delivery: boolean, zone?: string) {
  const subtotal = cart.reduce((sum, l) => sum + unit(l) * l.qty, 0)
  const fee = delivery && subtotal ? area(zone).fee : 0
  return { subtotal, fee, total: subtotal + fee }
}

export function restore(raw: string | null): Line[] {
  if (!raw) return []
  try {
    const entries: unknown = JSON.parse(raw)
    if (!Array.isArray(entries)) return []
    let result: Line[] = []
    for (const item of entries) {
      if (
        !item ||
        typeof item.large !== 'boolean' ||
        !Number.isInteger(item.qty) ||
        item.qty < 1 ||
        item.qty > maxQuantity ||
        !Array.isArray(item.extras) ||
        item.extras.length > extras.length ||
        toppings(item).length !== item.extras.length
      )
        continue
      if (item.slug === 'racik') {
        if (validRecipe(item.recipe) && !item.large && !item.extras.length)
          result = add(result, custom(item.recipe, item.qty))
      } else if (pizzaBySlug(item.slug) && item.recipe === undefined)
        result = add(result, line(item.slug, item.large, item.extras, item.qty))
    }
    return result
  } catch {
    return []
  }
}

export const emptyForm = { name: '', phone: '', address: '', time: '', payment: '' }
export type Details = typeof emptyForm & { delivery: boolean }
export type Errors = Partial<Record<keyof Details, string>>
export function validate(step: number, data: Details, slots = times): Errors {
  const errors: Errors = {}
  if (step === 1) {
    if (data.name.trim().length < 2) errors.name = 'Isi nama, minimal 2 karakter.'
    if (!/^(?:\+?62|0)8\d{8,11}$/.test(data.phone.replace(/[\s()-]/g, '')))
      errors.phone = 'Gunakan nomor HP Indonesia, misalnya 0812 3456 7890.'
  } else if (step === 2) {
    if (data.delivery && data.address.trim().length < 8)
      errors.address = 'Isi nama jalan dan nomor rumah, minimal 8 karakter.'
    if (!slots.includes(data.time)) errors.time = 'Pilih waktu yang kamu inginkan.'
  } else if (!payments.includes(data.payment)) errors.payment = 'Pilih cara pembayaran.'
  return errors
}

export type SummaryData = {
  id: string
  items: Line[]
  delivery: boolean
  zone: string
  time: string
  payment: string
}
export function whatsapp({ id, items, delivery, zone, time, payment }: SummaryData) {
  const { total, fee } = totals(items, delivery, zone)
  const text = [
    'Halo BARA! Ini simulasi pesanan ' + id,
    ...items.map(
      (item) =>
        item.qty + ' × ' + lineName(item) + ' (' + lineDetails(item) + ') ' + rupiah(unit(item) * item.qty),
    ),
    delivery ? 'Antar ke ' + zone + ' · ' + rupiah(fee) : 'Ambil di BARA',
    time + ' · ' + payment,
    'Total ' + rupiah(total),
  ].join('\n')
  return 'https://wa.me/6200000000000?text=' + encodeURIComponent(text)
}
