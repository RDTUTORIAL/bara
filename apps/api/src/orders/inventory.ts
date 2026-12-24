import { grace, incident, transition } from '../payments/state.js'
import type { Prisma } from '../generated/prisma/client.js'
import type { Database } from '../database.js'
type Tx = Prisma.TransactionClient

// One short write lock for this single store, shared by staff, checkout and expiry.
export async function lockInventory(tx: Tx) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(240217)`
}

export async function usage(tx: Tx, day: string) {
  const held = await tx.reservation.findMany({
    where: { localDate: new Date(day), status: { in: ['HELD', 'COMMITTED', 'CONSUMED'] } },
    select: { productSlug: true, qty: true, order: { select: { kitchenSlotId: true } } },
  })
  const products = new Map<string, number>()
  const hours = new Map<number, number>()
  for (const { productSlug, qty, order } of held) {
    products.set(productSlug, (products.get(productSlug) ?? 0) + qty)
    const time = order.kitchenSlotId.getTime()
    hours.set(time, (hours.get(time) ?? 0) + qty)
  }
  return { products, hours }
}

// Caller owns the store lock. Never reopen a released reservation.
export async function closeOrder(tx: Tx, id: string, now: Date, actor: 'SYSTEM' | 'GUEST' | 'CUSTOMER') {
  const p = await tx.payment.findUniqueOrThrow({ where: { orderId: id } })
  const active = !!p.reference && p.sessionState !== 'NONE'
  const expired = actor === 'SYSTEM'
  if (active) {
    await tx.payment.update({ where: { orderId: id }, data: { nextCheckAt: now, failures: 0 } })
    if (expired) await incident(tx, p.reference!, '', 'DEADLINE_UNKNOWN', now)
  }
  await transition(
    tx,
    id,
    now,
    expired ? (active ? 'PAYMENT_REVIEW' : 'PAYMENT_EXPIRED') : 'CHANGE_PLANS',
    expired ? (active ? 'REVIEW' : 'EXPIRED') : 'CANCELLED',
    'CANCELLED',
    undefined,
    actor,
  )
}

export async function expireOrders(db: Database, now: Date) {
  const where: Prisma.PaymentWhereInput = {
    status: { in: ['PENDING', 'REVIEW'] },
    order: { fulfillmentStatus: 'AWAITING_PAYMENT' },
    OR: [{ sessionState: 'NONE', payBy: { lte: now } }, { payBy: { lte: new Date(now.getTime() - grace) } }],
  }
  if (!(await db.payment.findFirst({ where, select: { orderId: true } }))) return
  let more = true
  while (more)
    more = await db.$transaction(async (tx) => {
      await lockInventory(tx)
      const due = await tx.payment.findMany({
        where,
        select: { orderId: true },
        orderBy: { payBy: 'asc' },
        take: 50,
      })
      for (const { orderId } of due) await closeOrder(tx, orderId, now, 'SYSTEM')
      return due.length === 50
    })
}
