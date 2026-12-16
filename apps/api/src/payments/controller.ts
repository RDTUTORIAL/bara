import type { Input } from '../access/contracts.js'
import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Prisma } from '../generated/prisma/client.js'
import { Database } from '../database.js'
import { CLOCK } from '../catalog/controller.js'
import { digest } from '../access/credentials.js'
import { requestKey } from '../access/order-contracts.js'
import { AccessBoundary, AccessErrors, type AccessRequest, Endpoint, fail, missing } from '../access/http.js'
import { lockSession } from '../orders/controller.js'
import { lockInventory } from '../orders/inventory.js'
import { visible } from '../orders/receipt.js'
import { Midtrans } from './midtrans.js'

export async function claimKey(
  tx: Prisma.TransactionClient,
  req: AccessRequest,
  operation: string,
  orderId: string,
  input: object,
) {
  const parsed = requestKey.safeParse(req.get('Idempotency-Key'))
  if (!parsed.success) return fail(400, 'INVALID_KEY', 'Kunci permintaan tidak valid.')
  const scope = { sessionId: req.current.id, operation, key: parsed.data }
  const fingerprint = digest(JSON.stringify(input))
  const prior = await tx.requestKey.findUnique({ where: { sessionId_operation_key: scope } })
  if (prior) {
    if (prior.fingerprint !== fingerprint)
      fail(409, 'KEY_REUSED', 'Kunci ini sudah digunakan untuk permintaan lain.')
    return false
  }
  await tx.requestKey.create({ data: { ...scope, orderId, fingerprint } })
  return true
}

const changed = () => fail(409, 'PAYMENT_CLOSED', 'Pembayaran tidak dapat dibuka. Muat ulang bukti pesanan.')
function checking(req: AccessRequest): never {
  req.res.set('Retry-After', '5')
  return fail(202, 'PROCESSING', 'Kami sedang mengecek pembayaranmu.')
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Payments {
  constructor(
    @Inject(Database) private db: Database,
    @Inject(Midtrans) private gateway: Midtrans,
    @Inject(CLOCK) private now: () => Date,
  ) {}
  @Endpoint('midtrans')
  async notification(@Body() event: Input<'midtrans'>) {
    const {
      order_id: reference,
      transaction_id: transactionId,
      transaction_status: status,
      gross_amount: amount,
      status_code,
      signature_key,
      refund_key,
      refund_amount,
    } = event
    if (!this.gateway.signed(reference, status_code, amount, signature_key))
      return fail(403, 'INVALID_SIGNATURE', 'Notifikasi tidak sah.')
    const fingerprint = digest(
      JSON.stringify([reference, transactionId, status, amount, status_code, refund_key, refund_amount]),
    )
    await this.db.$transaction(async (tx) => {
      await lockInventory(tx)
      const now = this.now()
      const payment = await tx.payment.findUnique({ where: { reference } })
      const known = payment && payment.merchantId === this.gateway.merchant && payment.sessionState !== 'NONE'
      const saved = await tx.paymentEvent.createMany({
        data: [
          {
            fingerprint,
            reference,
            transactionId,
            status,
            amount,
            receivedAt: now,
            result: known ? 'QUEUED' : 'QUARANTINED',
          },
        ],
        skipDuplicates: true,
      })
      if (!saved.count) return
      if (!known) {
        await tx.paymentCase.createMany({
          data: [
            { reference, transactionId: transactionId ?? '', kind: 'UNKNOWN_REFERENCE', createdAt: now },
          ],
          skipDuplicates: true,
        })
        return
      }
      await tx.payment.update({ where: { reference }, data: { nextCheckAt: now } })
    })
    return { ok: true }
  }

  @Endpoint('paymentSession')
  async open(@Req() req: AccessRequest, @Param('id') orderId: string) {
    if (!this.gateway.merchant) return fail(409, 'PAYMENTS_DISABLED', 'Pembayaran belum aktif.')
    const leaseId = randomUUID()
    const result = await this.db.$transaction(async (tx) => {
      await lockInventory(tx)
      await lockSession(tx, req.current.id)
      const order = await tx.order.findFirst({
        where: { id: orderId, ...visible(req.current, true) },
        include: { payment: true },
      })
      if (!order) return missing()
      const payment = order.payment!
      const now = this.now()
      if (
        !payment.reference ||
        payment.merchantId !== this.gateway.merchant ||
        payment.status !== 'PENDING' ||
        order.fulfillmentStatus !== 'AWAITING_PAYMENT' ||
        payment.payBy <= now
      )
        return changed()
      await claimKey(tx, req, 'paymentSession', orderId, { orderId })
      if (payment.sessionState === 'OPEN')
        return {
          state: 'open' as const,
          url: this.gateway.unseal(payment.reference, payment.sessionCipher!),
          payBy: payment.payBy,
        }
      if (payment.sessionState !== 'NONE') return { state: 'checking' as const }
      if (payment.payBy.getTime() - now.getTime() < 60000) return changed()
      const leaseUntil = new Date(now.getTime() + 15000)
      await tx.payment.update({
        where: { orderId },
        data: { sessionState: 'CREATING', leaseId, leaseUntil, nextCheckAt: leaseUntil },
      })
      return {
        state: 'create' as const,
        reference: payment.reference,
        amount: payment.amount,
        payBy: payment.payBy,
        now,
      }
    })
    if (result.state === 'checking') return checking(req)
    if (result.state === 'open') return { redirectUrl: result.url, expiresAt: result.payBy.toISOString() }
    let url: string
    try {
      url = await this.gateway.open(orderId, result.reference, result.amount, result.now, result.payBy)
    } catch {
      await this.db.payment.updateMany({
        where: { orderId, leaseId, sessionState: 'CREATING' },
        data: {
          sessionState: 'UNKNOWN',
          leaseId: null,
          leaseUntil: null,
          nextCheckAt: this.now(),
        },
      })
      return checking(req)
    }
    await this.db.$transaction(async (tx) => {
      await lockInventory(tx)
      const now = this.now()
      const stored = await tx.payment.updateMany({
        where: { orderId, leaseId, sessionState: 'CREATING', status: 'PENDING', payBy: { gt: now } },
        data: {
          sessionState: 'OPEN',
          sessionCipher: this.gateway.seal(result.reference, url),
          leaseId: null,
          leaseUntil: null,
          nextCheckAt: new Date(Math.min(now.getTime() + 60000, result.payBy.getTime())),
        },
      })
      if (!stored.count) return changed()
      await lockSession(tx, req.current.id)
    })
    return { redirectUrl: url, expiresAt: result.payBy.toISOString() }
  }
}
