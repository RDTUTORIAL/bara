import type { Prisma } from '../generated/prisma/client.js'
import type { AccessRequest } from '../access/http.js'
import { missing } from '../access/http.js'
type Session = AccessRequest['current']

export function visible(session: Session, write = false): Prisma.OrderWhereInput {
  return {
    OR: [
      ...(session.userId ? [{ userId: session.userId }] : []),
      { grants: { some: { sessionId: session.id, ...(write && { readOnly: false }) } } },
    ],
  }
}

export const overview = {
  payment: { select: { status: true, payBy: true, merchantId: true, sessionState: true, primaryId: true } },
} as const
export function summary(row: Prisma.OrderGetPayload<{ include: typeof overview }>) {
  const { id, number, version, createdAt, fulfillmentStatus, total, slotId, mode, payment } = row
  return {
    id,
    number,
    version,
    createdAt: createdAt.toISOString(),
    fulfillmentStatus,
    paymentStatus: payment!.status,
    payBy: payment!.payBy.toISOString(),
    total: Number(total),
    currency: 'IDR' as const,
    mode,
    startsAt: slotId.toISOString(),
    endsAt: new Date(slotId.getTime() + 3600000).toISOString(),
  }
}

export async function receipt(
  tx: Prisma.TransactionClient,
  session: Session,
  id: string,
  merchant: string | undefined,
  now: Date,
) {
  const row = await tx.order.findFirst({
    where: { id, ...visible(session) },
    include: overview,
  })
  if (!row) return missing()
  // Read one relation at a time on the transaction's single PostgreSQL connection.
  const grant = row.userId
    ? null
    : await tx.guestAccess.findUniqueOrThrow({
        where: { sessionId_orderId: { sessionId: session.id, orderId: id } },
      })
  const readOnly = grant?.readOnly ?? false
  const items = await tx.orderItem.findMany({
    where: { orderId: id },
    orderBy: { position: 'asc' },
    select: {
      slug: true,
      name: true,
      qty: true,
      sizeCm: true,
      basePrice: true,
      unitPrice: true,
      options: {
        select: { kind: true, code: true, name: true, price: true },
        orderBy: [{ kind: 'asc' }, { code: 'asc' }],
      },
    },
  })
  const history = await tx.orderHistory.findMany({
    where: { orderId: id },
    select: { version: true, status: true, at: true, reason: true },
    orderBy: { version: 'asc' },
  })
  const base = summary(row)
  const allowedActions: string[] = []
  const info = readOnly ? null : await tx.orderContact.findUniqueOrThrow({ where: { orderId: id } })
  if (info) {
    if (
      base.fulfillmentStatus === 'AWAITING_PAYMENT' &&
      base.paymentStatus === 'PENDING' &&
      row.payment!.payBy > now
    )
      allowedActions.push('CANCEL')
    if (
      base.paymentStatus === 'PENDING' &&
      merchant &&
      row.payment?.merchantId === merchant &&
      (row.payment.sessionState === 'OPEN' ||
        (row.payment.sessionState === 'NONE' && row.payment.payBy.getTime() - now.getTime() >= 60000)) &&
      row.payment.payBy > now
    )
      allowedActions.push('OPEN_PAYMENT')
    if (!row.userId) allowedActions.push('SHARE')
  }
  const payment = row.payment!
  const extra = payment.primaryId
    ? await tx.refund.findMany({
        where: { attempt: { orderId: id }, attemptId: { not: payment.primaryId } },
        select: { state: true },
      })
    : []
  return {
    ...base,
    checkingPayment:
      payment.status === 'PENDING' &&
      (payment.sessionState === 'UNKNOWN' || payment.sessionState === 'CREATING' || payment.payBy <= now),
    additionalRefundStatus: !extra.length
      ? undefined
      : extra.some((r) => r.state === 'REVIEW')
        ? 'REVIEW'
        : extra.every((r) => r.state === 'CONFIRMED')
          ? 'REFUNDED'
          : 'REFUND_PENDING',
    subtotal: Number(row.subtotal),
    deliveryFee: row.deliveryFee,
    zoneName: row.zoneName ?? undefined,
    items,
    readOnly,
    history: history.map((h) => ({ ...h, at: h.at.toISOString() })),
    allowedActions,
    ...(info && {
      contact: { name: info.name, phone: info.phone },
      address: info.address ?? undefined,
      note: info.note ?? undefined,
    }),
  }
}
