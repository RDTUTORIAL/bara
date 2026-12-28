import { z } from 'zod'
import { status, summary, phone, orderQuery } from './order-contracts.js'

export const action = z.enum([
  'ACCEPT',
  'REJECT',
  'CANCEL',
  'PREPARE',
  'BAKE',
  'PACK',
  'READY_FOR_PICKUP',
  'DISPATCH',
  'COMPLETE',
])
const reason = z.enum(['SOLD_OUT', 'SLOT_UNAVAILABLE', 'NO_COURIER', 'CUSTOMER_REQUEST', 'STORE_ISSUE'])
const kitchenNote = z
  .string()
  .trim()
  .min(1)
  .max(140)
  .regex(/^[\p{L}\p{M} .,!?'-]+$/u)
const courier = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[\p{L}\p{M} .'-]+$/u)
const input = z.union([
  z.strictObject({ action: z.literal('ACCEPT'), kitchenNote: kitchenNote.optional() }),
  z.strictObject({ action: z.enum(['REJECT', 'CANCEL']), reason }),
  z.strictObject({ action: z.literal('DISPATCH'), courier }),
  z.strictObject({ action: z.enum(['PREPARE', 'BAKE', 'PACK', 'READY_FOR_PICKUP', 'COMPLETE']) }),
])
const items = z.array(
  z.strictObject({ slug: z.string(), name: z.string(), sizeCm: z.int(), qty: z.int(), options: z.array(z.string()) }),
)
const ticket = z.strictObject({
  id: z.uuid(),
  number: z.string(),
  mode: summary.shape.mode,
  fulfillmentStatus: status,
  version: z.int(),
  prepStartAt: z.iso.datetime(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  onHold: z.boolean(),
  ticketId: z.uuid(),
  kitchenNote: kitchenNote.optional(),
  items,
  actions: z.array(action),
})
const row = summary.extend({
  items,
  prepStartAt: z.iso.datetime(),
  attention: z.enum(['REMINDER', 'ESCALATED']).optional(),
  actions: z.array(action),
  ticketId: z.uuid().optional(),
  zoneName: z.string().optional(),
})
const detail = row.extend({
  courier: courier.optional(),
  kitchenNote: kitchenNote.optional(),
  contact: z
    .strictObject({ name: z.string(), phone, address: z.string().optional(), note: z.string().optional() })
    .optional(),
})
const page = orderQuery.pick({ cursor: true, limit: true })
export const queueQuery = page.extend({
  date: z.iso.date().optional(),
  mode: summary.shape.mode.optional(),
  status: status.optional(),
  number: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{1,24}$/)
    .optional(),
})
const cursor = z.uuid().nullable()
const count = z.int().nonnegative()
export const operationRoutes = {
  dailyReport: {
    method: 'GET',
    path: '/staff/reports/daily',
    status: 200,
    auth: 'ADMIN',
    input: z.strictObject({ date: z.iso.date() }),
    output: z.strictObject({
      date: z.iso.date(),
      orders: count,
      completed: count,
      cancelled: count,
      qris: count,
      bankTransfer: count,
      gross: count,
      refunded: count,
      openCases: count,
    }),
  },
  staffOrders: {
    method: 'GET',
    path: '/staff/orders',
    status: 200,
    auth: 'STAFF',
    input: queueQuery,
    output: z.strictObject({ items: z.array(row), nextCursor: cursor }),
  },
  staffOrder: { method: 'GET', path: '/staff/orders/:id', status: 200, auth: 'STAFF', output: detail },
  tickets: {
    method: 'GET',
    path: '/staff/tickets',
    status: 200,
    auth: 'STAFF',
    input: page,
    output: z.strictObject({ items: z.array(ticket), nextCursor: cursor }),
  },
  transition: {
    method: 'POST',
    path: '/staff/orders/:id/transitions',
    status: 200,
    auth: 'STAFF',
    input,
    output: z.strictObject({
      id: z.uuid(),
      version: z.int(),
      fulfillmentStatus: status,
      ticketId: z.uuid().optional(),
    }),
  },
} as const
