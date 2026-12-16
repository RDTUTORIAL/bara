import type { Prisma } from '../generated/prisma/client.js'
import type { Database } from '../database.js'
type Tx = Prisma.TransactionClient

// One short write lock for this single store, shared by staff, checkout and expiry.
export async function lockInventory(tx: Tx) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(240217)`
}

export async function usage(tx: Tx, day: string) {
  const held = await tx.reservation.findMany({
    where: { localDate: new Date(day), status: 'HELD' },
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

// Caller owns the inventory lock. Only a pending order may free a hold.
export async function closeOrder(tx: Tx, id: string, now: Date, actor: 'SYSTEM' | 'GUEST' | 'CUSTOMER') {
  const expired = actor === 'SYSTEM'
  const order = await tx.order.update({
    where: { id, fulfillmentStatus: 'AWAITING_PAYMENT', payment: { status: 'PENDING' } },
    data: {
      fulfillmentStatus: 'CANCELLED',
      version: { increment: 1 },
      payment: {
        update: { sessionState: 'CLOSED', sessionCipher: null, status: expired ? 'EXPIRED' : 'CANCELLED' },
      },
      reservations: { updateMany: { where: { status: 'HELD' }, data: { status: 'RELEASED' } } },
    },
    select: { version: true },
  })
  await tx.orderHistory.create({
    data: {
      orderId: id,
      version: order.version,
      at: now,
      actor,
      previous: 'AWAITING_PAYMENT',
      status: 'CANCELLED',
      reason: expired ? 'PAYMENT_EXPIRED' : 'CHANGE_PLANS',
    },
  })
}

export async function expireOrders(db: Database, now: Date) {
  const where = { status: 'PENDING' as const, payBy: { lte: now } }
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
