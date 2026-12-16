import { confirmRefund } from './refunds.js'
import { z } from 'zod'
import type { Payment, Prisma } from '../generated/prisma/client.js'
import { providerId } from '../access/payment-contracts.js'
import { rupiah } from './midtrans.js'
import { grace, incident, review, transition } from './state.js'

const response = z.object({
  order_id: z.string(),
  transaction_id: providerId,
  merchant_id: z.string(),
  currency: z.literal('IDR'),
  status_code: z.string(),
  transaction_status: providerId,
  payment_type: providerId,
  gross_amount: z.string(),
  fraud_status: providerId.optional(),
  settlement_time: z.string().optional(),
  refund_amount: z.union([z.string(), z.number()]).optional(),
})

export function verified(p: Payment, raw: unknown, id?: string) {
  const parsed = response.safeParse(raw)
  if (!parsed.success) return null
  const r = parsed.data
  if (
    r.order_id !== p.reference ||
    r.merchant_id !== p.merchantId ||
    (id && r.transaction_id !== id) ||
    rupiah(r.gross_amount) !== p.amount ||
    (r.transaction_status === 'settlement' && r.status_code !== '200')
  )
    return null
  return r
}
export type Observation = z.infer<typeof response>
type Tx = Prisma.TransactionClient
function paidTime(value: string | undefined) {
  if (!value || !/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(value)) return null
  const time = new Date(value.replace(' ', 'T') + '+07:00')
  if (
    !Number.isFinite(time.getTime()) ||
    new Date(time.getTime() + 7 * 3600000).toISOString().slice(0, 19) !== value.replace(' ', 'T')
  )
    return null
  return time
}

// Provider reference order does not establish which attempt actually paid first.
export function settlementRank(r: Observation, createdAt: Date, now: Date) {
  const time = paidTime(r.settlement_time)
  if (
    r.transaction_status !== 'settlement' ||
    (r.fraud_status && r.fraud_status !== 'accept') ||
    !['qris', 'bank_transfer'].includes(r.payment_type) ||
    !time ||
    time > now ||
    time.getTime() < Math.floor(createdAt.getTime() / 1000) * 1000
  )
    return Infinity
  return time.getTime()
}
export async function apply(tx: Tx, orderId: string, r: Observation, now: Date, moreAttempts: boolean) {
  const p = await tx.payment.findUniqueOrThrow({ where: { orderId }, include: { order: true } })
  const { transaction_id: id, transaction_status: status, payment_type: channel } = r
  const old = await tx.paymentAttempt.findUnique({ where: { id }, include: { refund: true } })
  if (old && (old.orderId !== orderId || old.channel !== channel))
    return review(tx, p, id, 'IDENTITY_MISMATCH', now)
  const paidAt = old?.paidAt ?? (status === 'settlement' ? paidTime(r.settlement_time) : null)
  const fullRefund =
    status === 'refund' &&
    rupiah(String(r.refund_amount)) === p.amount &&
    (!r.fraud_status || r.fraud_status === 'accept')
  const data = {
    status: status === 'refund' && !fullRefund ? 'unconfirmed_refund' : status,
    channel,
    fraud: r.fraud_status ?? null,
    verifiedAt: now,
    paidAt,
  }
  await tx.paymentAttempt.upsert({
    where: { id },
    create: { ...data, id, orderId, amount: p.amount },
    update: data,
  })
  if (fullRefund && old?.refund?.state === 'CONFIRMED') return
  if (
    old?.status === data.status &&
    ['refund', 'chargeback'].includes(data.status) &&
    (await tx.paymentCase.findFirst({
      where: { reference: p.reference!, transactionId: id, kind: 'REVERSAL', resolvedAt: { not: null } },
    }))
  )
    return
  if (fullRefund && old?.refund?.state === 'SUBMITTED' && old.refund.approvedBy)
    return confirmRefund(tx, orderId, old.refund, now, 'MIDTRANS-' + id)
  if (
    ['partial_refund', 'partial_chargeback', 'chargeback', 'refund'].includes(status) ||
    (p.primaryId === id && status !== 'settlement') ||
    (old?.paidAt && status !== 'settlement')
  ) {
    if (old?.refund && old.refund.state !== 'CONFIRMED')
      await tx.refund.update({ where: { attemptId: id }, data: { state: 'REVIEW' } })
    return review(tx, p, id, 'REVERSAL', now)
  }
  if (['pending', 'deny', 'failure', 'cancel', 'expire'].includes(status)) return
  if (
    status !== 'settlement' ||
    (r.fraud_status && r.fraud_status !== 'accept') ||
    !['qris', 'bank_transfer'].includes(channel)
  )
    return review(tx, p, id, 'SUSPICIOUS', now)
  if (p.primaryId === id || old?.refund) return
  const extra = !!p.primaryId
  const expired = now.getTime() >= p.payBy.getTime() + grace || now >= p.order.prepStartAt
  const validTime =
    paidAt && paidAt <= now && paidAt.getTime() >= Math.floor(p.order.createdAt.getTime() / 1000) * 1000
  if (
    !extra &&
    p.status === 'PENDING' &&
    p.order.fulfillmentStatus === 'AWAITING_PAYMENT' &&
    !expired &&
    validTime &&
    paidAt < p.payBy
  ) {
    return transition(tx, orderId, now, 'PAYMENT_VERIFIED', 'PAID', 'AWAITING_ACCEPTANCE', id)
  }
  if (!extra && p.status === 'PENDING' && moreAttempts) return
  const reason = extra
    ? 'OVERPAYMENT'
    : p.order.fulfillmentStatus === 'CANCELLED' || expired || validTime
      ? 'LATE_PAYMENT'
      : 'UNCERTAIN_TIME'
  await incident(tx, p.reference!, id, reason, now)
  await tx.refund.create({ data: { attemptId: id, amount: p.amount, createdAt: now, reason } })
  if (extra) await transition(tx, orderId, now, 'ADDITIONAL_REFUND', p.status, p.order.fulfillmentStatus)
  else await transition(tx, orderId, now, 'REFUND_REQUESTED', 'REFUND_PENDING', 'CANCELLED', id)
}
