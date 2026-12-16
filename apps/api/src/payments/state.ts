import type { OrderStatus, Payment, PaymentStatus, Prisma } from '../generated/prisma/client.js'
type Tx = Prisma.TransactionClient

export const grace = 300000
export async function incident(tx: Tx, reference: string, transactionId: string, kind: string, now: Date) {
  await tx.paymentCase.createMany({
    data: [{ reference, transactionId, kind, createdAt: now }],
    skipDuplicates: true,
  })
}

// All transitions run under the store write lock. Close the URL and update the
// receipt, timeline and allocation together, including for money-only changes.
export async function transition(
  tx: Tx,
  orderId: string,
  now: Date,
  reason: string,
  paymentStatus: PaymentStatus,
  status: OrderStatus,
  primaryId?: string,
  actor = 'SYSTEM',
) {
  const before = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { fulfillmentStatus: true },
  })
  if (before.fulfillmentStatus === 'CANCELLED' && status !== 'CANCELLED') throw new Error('Pesanan tertutup.')
  if (status === 'CANCELLED' || status === 'COMPLETED')
    await tx.kitchenTicket.updateMany({ where: { orderId, closedAt: null }, data: { closedAt: now } })
  const order = await tx.order.update({
    where: { id: orderId },
    data: {
      version: { increment: 1 },
      fulfillmentStatus: status,
      payment: { update: { status: paymentStatus, primaryId, sessionState: 'CLOSED', sessionCipher: null } },
      ...(status !== 'AWAITING_PAYMENT' && {
        reservations: {
          updateMany: {
            where: { status: { in: ['HELD', 'COMMITTED'] } },
            data: {
              status: status === 'CANCELLED' ? 'RELEASED' : status === 'PREPARING' ? 'CONSUMED' : 'COMMITTED',
            },
          },
        },
      }),
    },
    select: { version: true },
  })
  // NOTIFY is delivered by PostgreSQL only when this transaction commits.
  await tx.$queryRaw`SELECT pg_notify('bara_orders', ${orderId})::text`
  await tx.orderHistory.create({
    data: {
      orderId,
      at: now,
      version: order.version,
      previous: before.fulfillmentStatus,
      status,
      actor,
      reason,
    },
  })
}

export async function review(tx: Tx, p: Payment, id: string, kind: string, now: Date) {
  await incident(tx, p.reference!, id, kind, now)
  if (p.primaryId && id && id !== p.primaryId) return
  const order = await tx.order.findUniqueOrThrow({ where: { id: p.orderId } })
  if (p.status !== 'REVIEW')
    await transition(tx, p.orderId, now, 'PAYMENT_REVIEW', 'REVIEW', order.fulfillmentStatus)
}
