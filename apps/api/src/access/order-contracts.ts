import { z } from 'zod'

export const phone = z
  .string()
  .trim()
  .max(20)
  .refine((v) => /^(?:\+?62|0)8\d{8,11}$/.test(v.replace(/[\s()-]/g, '')))
export const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
export const requestKey = z
  .string()
  .regex(/^(?:[a-f0-9]{32,128}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i)
const contact = z.strictObject({ name: z.string().trim().min(2).max(100), phone })
const address = z.string().trim().min(8).max(500).optional()
const note = z.string().trim().max(250).optional()
const create = z.strictObject({ quoteId: z.uuid(), contact, address, note, paymentMethod: z.literal('SNAP') })
const money = z.int().nonnegative()
export const status = z.enum([
  'AWAITING_PAYMENT',
  'AWAITING_ACCEPTANCE',
  'CANCELLED',
  'ACCEPTED',
  'PREPARING',
  'BAKING',
  'PACKED',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'COMPLETED',
])
export const summary = z.strictObject({
  id: z.uuid(),
  number: z.string(),
  version: z.int(),
  createdAt: z.iso.datetime(),
  fulfillmentStatus: status,
  paymentStatus: z.enum([
    'PENDING',
    'CANCELLED',
    'EXPIRED',
    'FAILED',
    'PAID',
    'REVIEW',
    'REFUND_PENDING',
    'REFUNDED',
  ]),
  total: money,
  currency: z.literal('IDR'),
  payBy: z.iso.datetime(),
  mode: z.enum(['PICKUP', 'DELIVERY']),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
})
const receipt = summary.extend({
  checkingPayment: z.boolean(),
  additionalRefundStatus: z.enum(['REFUND_PENDING', 'REFUNDED', 'REVIEW']).optional(),
  readOnly: z.boolean(),
  zoneName: z.string().optional(),
  subtotal: money,
  deliveryFee: money,
  contact: contact.optional(),
  address,
  note,
  allowedActions: z.array(z.enum(['CANCEL', 'SHARE', 'OPEN_PAYMENT'])),
  items: z.array(
    z.strictObject({
      slug: z.string(),
      name: z.string(),
      sizeCm: z.int(),
      qty: z.int(),
      basePrice: money,
      unitPrice: money,
      options: z.array(
        z.strictObject({
          kind: z.enum(['base', 'cheese', 'topping', 'extra']),
          code: z.string(),
          name: z.string(),
          price: money,
        }),
      ),
    }),
  ),
  history: z.array(
    z.strictObject({
      version: z.int(),
      at: z.iso.datetime(),
      status,
      reason: z.enum([
        'ORDER_CREATED',
        'PAYMENT_EXPIRED',
        'CHANGE_PLANS',
        'PAYMENT_VERIFIED',
        'PAYMENT_REVIEW',
        'PAYMENT_CLOSED',
        'REFUND_REQUESTED',
        'REFUND_CONFIRMED',
        'ADDITIONAL_REFUND',
        'PAYMENT_RESTORED',
        'ACCEPT',
        'REJECT',
        'CANCEL',
        'PREPARE',
        'BAKE',
        'PACK',
        'READY_FOR_PICKUP',
        'DISPATCH',
        'COMPLETE',
      ]),
    }),
  ),
})
export const orderQuery = z.strictObject({
  limit: z
    .string()
    .regex(/^(?:[1-9]\d?|100)$/)
    .optional(),
  cursor: z.uuid().optional(),
  quoteId: z.uuid().optional(),
})
export const orderRoutes = {
  orders: {
    method: 'GET',
    path: '/orders',
    status: 200,
    input: orderQuery,
    output: z.strictObject({ items: z.array(summary), nextCursor: z.uuid().nullable() }),
  },
  shareOrder: {
    method: 'POST',
    path: '/orders/:id/access-links',
    status: 201,
    limited: true,
    output: z.strictObject({ token, expiresAt: z.iso.datetime() }),
  },
  guestAccess: {
    method: 'POST',
    path: '/guest-access',
    status: 200,
    limited: true,
    input: z.strictObject({ token }),
    output: z.strictObject({ id: z.uuid() }),
  },
  resolveOrder: {
    method: 'POST',
    path: '/quotes/:id/resolve',
    status: 200,
    limited: true,
    output: z.strictObject({ orderId: z.uuid().nullable() }),
  },
  paymentSession: {
    method: 'POST',
    path: '/orders/:id/payment-session',
    status: 200,
    limited: true,
    output: z.strictObject({ redirectUrl: z.url(), expiresAt: z.iso.datetime() }),
  },
  createOrder: { method: 'POST', path: '/orders', status: 201, input: create, output: receipt },
  order: { method: 'GET', path: '/orders/:id', status: 200, output: receipt },
  cancelOrder: {
    method: 'POST',
    path: '/orders/:id/cancellations',
    status: 200,
    input: z.strictObject({ reason: z.literal('CHANGE_PLANS') }),
    output: receipt,
  },
} as const
