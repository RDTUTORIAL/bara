import { z } from 'zod'

export const providerId = z.string().regex(/^[A-Za-z0-9_-]{1,96}$/)
const evidence = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]{5,99}$/)
const refund = z.strictObject({
  id: z.uuid(),
  orderId: z.uuid(),
  number: z.string(),
  attemptId: providerId,
  channel: providerId,
  amount: z.int().positive(),
  state: z.enum(['REQUESTED', 'APPROVED', 'MANUAL', 'SUBMITTED', 'REVIEW', 'CONFIRMED']),
  reason: z.string(),
  createdAt: z.iso.datetime(),
})
const issue = z.strictObject({
  id: z.uuid(),
  reference: z.string(),
  transactionId: z.string(),
  kind: z.string(),
  awaitingCourier: z.boolean(),
  createdAt: z.iso.datetime(),
})
const eligible = z.strictObject({
  orderId: z.uuid(),
  number: z.string(),
  attemptId: providerId,
  amount: z.int().positive(),
})
export const paymentRoutes = {
  paymentCases: {
    method: 'GET',
    path: '/staff/payments/cases',
    auth: 'ADMIN',
    status: 200,
    output: z.strictObject({ items: z.array(issue) }),
  },
  resolvePaymentCase: {
    method: 'POST',
    path: '/staff/payments/cases/:id/resolutions',
    auth: 'OWNER',
    status: 200,
    input: z.strictObject({
      decision: z.enum(['RESTORE', 'REVERSED', 'CHECKED']),
      evidence,
      handover: z.enum(['DELIVERED', 'NOT_DELIVERED']).optional(),
    }),
    output: z.strictObject({ ok: z.literal(true) }),
  },
  refunds: {
    method: 'GET',
    path: '/staff/refunds',
    auth: 'ADMIN',
    status: 200,
    output: z.strictObject({ items: z.array(refund), eligible: z.array(eligible) }),
  },
  requestRefund: {
    method: 'POST',
    path: '/staff/orders/:id/refunds',
    auth: 'ADMIN',
    status: 200,
    input: z.strictObject({
      attemptId: providerId,
      reason: z.enum(['ORDER_CANCELLED', 'OVERPAYMENT', 'LATE_PAYMENT']),
    }),
    output: refund,
  },
  approveRefund: {
    method: 'POST',
    path: '/staff/refunds/:id/approvals',
    auth: 'OWNER',
    status: 202,
    output: refund,
  },
  manualRefund: {
    method: 'POST',
    path: '/staff/refunds/:id/manual-confirmations',
    auth: 'OWNER',
    status: 200,
    input: z.strictObject({ evidence }),
    output: refund,
  },
  midtrans: {
    method: 'POST',
    path: '/webhooks/midtrans',
    status: 200,
    // Midtrans adds fields per channel. Only keep the notification identifiers.
    input: z.object({
      order_id: z.string().regex(/^[A-Za-z0-9_.~-]{1,100}$/),
      transaction_id: providerId.optional(),
      transaction_status: providerId,
      gross_amount: z.string().regex(/^\d{1,16}(?:\.\d{1,2})?$/),
      status_code: z.string().regex(/^\d{3}$/),
      signature_key: z.string().max(256),
      refund_key: z.string().max(128).optional(),
      refund_amount: z.union([z.string().max(32), z.number()]).optional(),
    }),
    output: z.strictObject({ ok: z.literal(true) }),
  },
} as const
