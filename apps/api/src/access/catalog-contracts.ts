import { z } from 'zod'

const code = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/)
const qty = z.int().min(1).max(99)
const uniqueCodes = (max: number) =>
  z
    .array(code)
    .max(max)
    .refine((a) => new Set(a).size === a.length)
const regular = z.strictObject({
  slug: code.refine((slug) => slug !== 'racik'),
  sizeCm: z.union([z.literal(28), z.literal(33)]),
  extras: uniqueCodes(3),
  qty,
})
export const maxToppings = 4
const custom = z.strictObject({
  slug: z.literal('racik'),
  sizeCm: z.literal(28),
  qty,
  recipe: z.strictObject({ base: code, cheese: code, toppings: uniqueCodes(maxToppings) }),
})
const pickup = z.strictObject({ mode: z.literal('PICKUP') })
const delivery = z.strictObject({ mode: z.literal('DELIVERY'), zone: code })
export const slotQuery = z.discriminatedUnion('mode', [pickup, delivery])
const slotId = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$/)
const requested = { slotId: z.union([slotId, z.literal('ASAP')]) }
export const quoteInput = z.strictObject({
  items: z
    .array(z.union([custom, regular]))
    .min(1)
    .max(50),
  fulfillment: z.discriminatedUnion('mode', [pickup.extend(requested), delivery.extend(requested)]),
})
export type Selection = z.infer<typeof quoteInput>
export type Choice = Selection['items'][number]

const money = z.int().min(0)
const price = z.int().min(0).max(10000000)
const variant = z.strictObject({ sizeCm: z.union([z.literal(28), z.literal(33)]), price: price.positive() })
const option = z.strictObject({
  kind: z.enum(['extra', 'base', 'cheese', 'topping']),
  code,
  price,
  available: z.boolean(),
})
const product = z.strictObject({
  slug: code,
  name: z.string(),
  ingredients: z.string(),
  image: z.string(),
  origins: z.array(code),
  filters: z.array(z.string()),
  active: z.boolean(),
  version: z.int(),
  available: z.boolean(),
  variants: z.array(variant),
  options: z.array(option.extend({ name: z.string(), image: z.string().nullable() })),
})
const catalog = z.strictObject({ version: z.string(), maxToppings: z.int(), items: z.array(product) })
// The hero, the menu grid and the kitchen board stay legible up to this many pizzas.
export const menuLimit = 12
const recipe = z.strictObject({
  name: z.string().trim().min(2).max(28),
  ingredients: z.string().trim().min(8).max(140),
  filters: z.array(z.enum(['Vegetarian', 'Pedas', 'Tanpa tomat'])).max(3),
  origins: z.array(z.enum(['tomato', 'basil', 'chili', 'shallot', 'lime', 'salt', 'oil', 'honey'])).max(8),
  image: z.uuid(),
})
const capacity = z.int().min(0).max(10000)
const newProduct = recipe.extend({
  active: z.boolean(),
  variants: z.array(variant).length(2),
  capacity,
})
const changeProduct = recipe
  .partial()
  .extend({
    active: z.boolean().optional(),
    variants: z.array(variant).min(1).max(2).optional(),
    options: z.array(option).min(1).max(20).optional(),
  })
  .refine((v) => Object.keys(v).length > 0)
const duration = z.int().min(1).max(180)
const zoneInput = z.strictObject({
  active: z.boolean(),
  fee: price,
  minMinutes: duration,
  maxMinutes: duration,
})
const zone = zoneInput.extend({ code, name: z.string(), version: z.int() })
const settings = z.strictObject({
  paused: z.boolean(),
  prepMinutes: z.int().min(1).max(120),
  opensAtMinute: z.int().min(0).max(1380).multipleOf(60),
  closesAtMinute: z.int().min(60).max(1440).multipleOf(60),
})
const day = z.iso.date()
const plan = z.strictObject({
  day,
  hours: z.array(z.strictObject({ hour: z.int().min(0).max(23), capacity })).max(24),
  limits: z.array(z.strictObject({ slug: code, capacity })).max(50),
})
const staffStore = settings.extend({ ...plan.shape, version: z.int(), zones: z.array(zone) })
const store = settings.extend({
  version: z.int(),
  serverTime: z.iso.datetime(),
  timeZone: z.literal('Asia/Makassar'),
  open: z.boolean(),
  zones: z.array(zone),
  paymentMethods: z.array(z.literal('SNAP')),
  contact: z.null(),
})
const slot = z.strictObject({ id: slotId, startsAt: z.iso.datetime(), endsAt: z.iso.datetime() })
const line = { unitPrice: money, lineTotal: money }
const promise = { slotId, startsAt: z.iso.datetime(), endsAt: z.iso.datetime() }
export const quote = z.strictObject({
  id: z.uuid(),
  expiresAt: z.iso.datetime(),
  items: z.array(z.union([custom.extend(line), regular.extend(line)])),
  fulfillment: z.discriminatedUnion('mode', [pickup.extend(promise), delivery.extend(promise)]),
  subtotal: money,
  deliveryFee: money,
  total: money,
  currency: z.literal('IDR'),
})
const publicRead = { method: 'GET', status: 200, public: true } as const
const admin = { auth: 'ADMIN', status: 200 } as const
export const catalogRoutes = {
  catalog: { ...publicRead, path: '/catalog', output: catalog },
  store: { ...publicRead, path: '/store', output: store },
  slots: {
    ...publicRead,
    path: '/slots',
    input: slotQuery,
    output: z.strictObject({ items: z.array(slot) }),
  },
  quote: { method: 'POST', path: '/quotes', status: 201, input: quoteInput, output: quote },
  confirmQuote: { method: 'POST', path: '/quotes/:id/confirm', status: 200, output: quote },
  staffProducts: { ...admin, method: 'GET', path: '/staff/products', output: catalog },
  createProduct: { auth: 'ADMIN', method: 'POST', path: '/staff/products', status: 201, input: newProduct, output: product },
  removeProduct: { ...admin, method: 'DELETE', path: '/staff/products/:slug', output: z.strictObject({ ok: z.literal(true) }) },
  uploadImage: {
    auth: 'ADMIN',
    method: 'POST',
    path: '/staff/images',
    status: 201,
    limited: true,
    output: z.strictObject({ id: z.uuid(), url: z.string() }),
  },
  editProduct: {
    ...admin,
    method: 'PATCH',
    path: '/staff/products/:slug',
    input: changeProduct,
    output: product,
  },
  staffStore: { ...admin, method: 'GET', path: '/staff/store', output: staffStore },
  editStore: {
    ...admin,
    method: 'PATCH',
    path: '/staff/store',
    input: settings
      .partial()
      .extend({ plan: plan.optional() })
      .refine((v) => Object.keys(v).length > 0),
    output: staffStore,
  },
  editZone: {
    ...admin,
    method: 'PUT',
    path: '/staff/zones/:code',
    input: zoneInput.refine((v) => v.minMinutes <= v.maxMinutes),
    output: zone,
  },
} as const
