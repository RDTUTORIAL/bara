import { z } from 'zod'

export const providerId = z.string().regex(/^[A-Za-z0-9_-]{1,96}$/)
export const paymentRoutes = {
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
