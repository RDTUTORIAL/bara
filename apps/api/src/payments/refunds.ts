import { lockInventory } from '../orders/inventory.js'
import type { Prisma, Refund } from '../generated/prisma/client.js'
import { incident, transition } from './state.js'
import { Midtrans } from './midtrans.js'
import type { Database } from '../database.js'
import type { Observation } from './verify.js'
type Tx = Prisma.TransactionClient

export async function confirmRefund(
  tx: Tx,
  orderId: string,
  refund: Refund,
  now: Date,
  evidence: string,
  actor = 'SYSTEM',
) {
  const payment = await tx.payment.findUniqueOrThrow({ where: { orderId }, include: { order: true } })
  await tx.refund.update({
    where: { id: refund.id },
    data: { state: 'CONFIRMED', confirmedAt: now, evidence },
  })
  const extra = payment.primaryId !== refund.attemptId
  await tx.paymentCase.updateMany({
    where: {
      reference: payment.reference!,
      transactionId: refund.attemptId,
      resolvedAt: null,
      kind: { in: ['LATE_PAYMENT', 'OVERPAYMENT', 'UNCERTAIN_TIME', 'REFUND_UNKNOWN'] },
    },
    data: { resolvedAt: now, resolvedBy: actor, evidence },
  })
  await transition(
    tx,
    orderId,
    now,
    extra ? 'ADDITIONAL_REFUND' : 'REFUND_CONFIRMED',
    extra ? payment.status : 'REFUNDED',
    payment.order.fulfillmentStatus,
    undefined,
    actor,
  )
}

// Only a fresh, verified settlement can authorize sending. Persist SUBMITTED
// first. A crash or lost response must never dispatch a second refund.
export async function prepareRefund(tx: Tx, orderId: string, r: Observation, now: Date) {
  const row = await tx.refund.findUnique({
    where: { attemptId: r.transaction_id },
    include: { attempt: true },
  })
  if (
    !row ||
    row.state !== 'APPROVED' ||
    row.attempt.orderId !== orderId ||
    row.attempt.status !== 'settlement' ||
    r.transaction_status !== 'settlement' ||
    (r.fraud_status && r.fraud_status !== 'accept') ||
    row.attempt.channel !== r.payment_type ||
    row.amount !== row.attempt.amount ||
    !row.approvedBy
  )
    return
  const p = await tx.payment.findUniqueOrThrow({ where: { orderId } })
  if (p.status === 'REVIEW' || (p.primaryId === row.attemptId && p.status !== 'REFUND_PENDING')) return
  if (
    await tx.paymentCase.count({
      where: {
        reference: p.reference!,
        transactionId: { in: ['', row.attemptId] },
        resolvedAt: null,
        kind: { in: ['REVERSAL', 'MISMATCH', 'IDENTITY_MISMATCH', 'SUSPICIOUS'] },
      },
    })
  )
    return
  if (r.payment_type === 'bank_transfer') {
    await tx.refund.update({ where: { id: row.id }, data: { state: 'MANUAL' } })
  } else if (r.payment_type === 'qris') {
    return tx.refund.update({ where: { id: row.id }, data: { state: 'SUBMITTED', sentAt: now } })
  }
}
export async function sendRefund(
  db: Database,
  gateway: Midtrans,
  refund: Refund,
  reference: string,
  now: Date,
) {
  try {
    const result = await gateway.refund(refund.attemptId, refund.id, refund.amount)
    if (result?.status_code === '200' || result?.status_code === '202') return
  } catch {
    /* A timeout is ambiguous. Keep the original refund key and check status. */
  }
  await db.$transaction(async (tx) => {
    await lockInventory(tx)
    const current = await tx.refund.findUnique({ where: { id: refund.id } })
    if (current?.state === 'SUBMITTED') await incident(tx, reference, refund.attemptId, 'REFUND_UNKNOWN', now)
  })
}
