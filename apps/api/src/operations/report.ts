import type { Database } from '../database.js'
import { midnight } from '../catalog/rules.js'

export async function dailyReport(db: Database, date: string) {
  const start = midnight(date)
  const period = { gte: new Date(start), lt: new Date(start + 86400000) }
  // Gross receipts include overpayments. Never count a rejected or unverified
  // attempt just because a provider supplied a timestamp.
  const [counts, received, refunds, openCases] = await db.$transaction(
    [
      db.order.groupBy({ by: ['fulfillmentStatus'], where: { createdAt: period }, _count: { _all: true } }),
      db.paymentAttempt.groupBy({
        by: ['channel'],
        where: { paidAt: period, OR: [{ funds: { some: {} } }, { refund: { isNot: null } }] },
        _sum: { amount: true },
      }),
      db.refund.aggregate({ where: { state: 'CONFIRMED', confirmedAt: period }, _sum: { amount: true } }),
      db.paymentCase.count({
        where: {
          createdAt: { lt: period.lt },
          OR: [{ resolvedAt: null }, { resolvedAt: { gte: period.lt } }],
        },
      }),
    ],
    { isolationLevel: 'RepeatableRead' },
  )
  const channel = (name: string) => Number(received.find((r) => r.channel === name)?._sum.amount ?? 0n)
  const qris = channel('qris'),
    bankTransfer = channel('bank_transfer')
  return {
    date,
    orders: counts.reduce((n, c) => n + c._count._all, 0),
    completed: counts.find((c) => c.fulfillmentStatus === 'COMPLETED')?._count._all ?? 0,
    cancelled: counts.find((c) => c.fulfillmentStatus === 'CANCELLED')?._count._all ?? 0,
    qris,
    bankTransfer,
    gross: qris + bankTransfer,
    refunded: Number(refunds._sum.amount ?? 0n),
    openCases,
  }
}
