import { z } from 'zod'

const code = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/)
const qty = z.int().min(1).max(99)
const uniqueCodes = (max: number) =>
  z
    .array(code)
    .max(max)
    .refine((a) => new Set(a).size === a.length)
const regular = z.strictObject({
  slug: z.enum(['margherita', 'matah', 'pedas', 'bianca']),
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
    .array(z.discriminatedUnion('slug', [regular, custom]))
    .min(1)
    .max(50),
  fulfillment: z.discriminatedUnion('mode', [pickup.extend(requested), delivery.extend(requested)]),
})
export type Selection = z.infer<typeof quoteInput>
export type Choice = Selection['items'][number]
