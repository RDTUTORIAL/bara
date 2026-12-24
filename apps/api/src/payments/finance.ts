import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import type { Input } from '../access/contracts.js'
import { requestKey } from '../access/order-contracts.js'
import {
  AccessBoundary,
  AccessErrors,
  type AccessRequest,
  Endpoint,
  audit,
  fail,
  missing,
} from '../access/http.js'
import { membership } from '../access/staff.js'
import { CLOCK } from '../catalog/controller.js'
import { Database } from '../database.js'
import type { Prisma } from '../generated/prisma/client.js'
import { lockInventory } from '../orders/inventory.js'
import { claimKey } from '../access/mutations.js'
import { Midtrans } from './midtrans.js'
import { confirmRefund } from './refunds.js'
import { transition } from './state.js'

const include = {
  attempt: {
    include: { payment: { include: { order: { select: { number: true, fulfillmentStatus: true } } } } },
  },
} as const
type Row = Prisma.RefundGetPayload<{ include: typeof include }>
function view(r: Row) {
  return {
    id: r.id,
    attemptId: r.attemptId,
    orderId: r.attempt.orderId,
    number: r.attempt.payment.order.number,
    amount: Number(r.amount),
    channel: r.attempt.channel,
    state: r.state,
    reason: r.reason,
    createdAt: r.createdAt.toISOString(),
  }
}
const blocked = () => fail(409, 'CHECK_REQUIRED', 'Periksa kembali status dana dan bukti transaksi.')
@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Finance {
  constructor(
    @Inject(Database) private db: Database,
    @Inject(Midtrans) private gateway: Midtrans,
    @Inject(CLOCK) private now: () => Date,
  ) {}
  @Endpoint('paymentCases')
  async cases() {
    const rows = await this.db.paymentCase.findMany({
      where: { resolvedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, reference: true, transactionId: true, kind: true, createdAt: true },
    })
    const outbound = await this.db.payment.findMany({
      where: {
        reference: { in: rows.map((r) => r.reference) },
        order: { fulfillmentStatus: 'OUT_FOR_DELIVERY' },
      },
      select: { reference: true },
    })
    const refs = new Set(outbound.map((r) => r.reference))
    return {
      items: rows.map((r) => ({
        ...r,
        awaitingCourier: refs.has(r.reference),
        createdAt: r.createdAt.toISOString(),
      })),
    }
  }
  @Endpoint('refunds')
  async list() {
    const [rows, paid] = await this.db.$transaction([
      this.db.refund.findMany({ include, orderBy: { createdAt: 'desc' } }),
      this.db.payment.findMany({
        where: {
          status: 'PAID',
          primary: { status: 'settlement', refund: null },
          order: { fulfillmentStatus: 'AWAITING_ACCEPTANCE' },
        },
        select: { orderId: true, primaryId: true, amount: true, order: { select: { number: true } } },
      }),
    ])
    return {
      items: rows.map(view),
      eligible: paid.map((p) => ({
        orderId: p.orderId,
        number: p.order.number,
        attemptId: p.primaryId!,
        amount: Number(p.amount),
      })),
    }
  }
  @Endpoint('requestRefund')
  request(@Req() req: AccessRequest, @Param('id') orderId: string, @Body() body: Input<'requestRefund'>) {
    return this.db.$transaction(async (tx) => {
      await membership(tx, req, true)
      await lockInventory(tx)
      const attempt = await tx.paymentAttempt.findFirst({
        where: { orderId, id: body.attemptId },
        include: { payment: { include: { order: true } }, refund: { include } },
      })
      if (!attempt) return missing()
      await claimKey(tx, req, 'requestRefund', orderId, { orderId, ...body })
      if (attempt.refund) return view(attempt.refund)
      const p = attempt.payment
      if (
        !this.gateway.merchant ||
        this.gateway.merchant !== p.merchantId ||
        body.reason !== 'ORDER_CANCELLED' ||
        p.status !== 'PAID' ||
        attempt.id !== p.primaryId ||
        attempt.status !== 'settlement' ||
        p.order.fulfillmentStatus !== 'AWAITING_ACCEPTANCE'
      )
        return blocked()
      const now = this.now()
      const refund = await tx.refund.create({
        data: {
          attemptId: attempt.id,
          amount: attempt.amount,
          reason: body.reason,
          requestedBy: req.current.userId,
          createdAt: now,
        },
        include,
      })
      await transition(
        tx,
        orderId,
        now,
        'REFUND_REQUESTED',
        'REFUND_PENDING',
        'CANCELLED',
        undefined,
        req.current.userId!,
      )
      await audit(tx, req.requestId, 'REFUND_REQUESTED', req.current.userId!, refund.id, body.reason)
      return view(refund)
    })
  }
  @Endpoint('approveRefund')
  approve(@Req() req: AccessRequest, @Param('id') id: string) {
    return this.change(req, id)
  }
  @Endpoint('manualRefund')
  manual(@Req() req: AccessRequest, @Param('id') id: string, @Body() body: Input<'manualRefund'>) {
    return this.change(req, id, body.evidence)
  }
  private change(req: AccessRequest, id: string, evidence?: string) {
    return this.db.$transaction(async (tx) => {
      await membership(tx, req)
      await lockInventory(tx)
      const r = await tx.refund.findUnique({ where: { id }, include })
      if (!r) return missing()
      const { orderId, payment: p } = r.attempt
      const action = evidence ? 'manualRefund' : 'approveRefund'
      if (!(await claimKey(tx, req, action, orderId, { id, evidence }))) return view(r)
      if (
        !this.gateway.merchant ||
        p.merchantId !== this.gateway.merchant ||
        r.attempt.status !== 'settlement' ||
        p.status === 'REVIEW' ||
        r.state === 'REVIEW'
      )
        return blocked()
      const now = this.now()
      if (evidence) {
        if (r.state !== 'MANUAL' || r.attempt.channel !== 'bank_transfer' || !r.approvedBy) return blocked()
        await confirmRefund(tx, orderId, r, now, evidence, req.current.userId!)
      } else {
        if (r.state !== 'REQUESTED') return view(r)
        await tx.refund.update({
          where: { id },
          data: { state: 'APPROVED', approvedAt: now, approvedBy: req.current.userId },
        })
        await tx.payment.update({ where: { orderId }, data: { nextCheckAt: now } })
      }
      await audit(
        tx,
        req.requestId,
        evidence ? 'MANUAL_REFUND' : 'REFUND_APPROVED',
        req.current.userId!,
        id,
        r.reason,
      )
      return view(await tx.refund.findUniqueOrThrow({ where: { id }, include }))
    })
  }
  @Endpoint('resolvePaymentCase')
  resolve(@Req() req: AccessRequest, @Param('id') id: string, @Body() body: Input<'resolvePaymentCase'>) {
    return this.db.$transaction(async (tx) => {
      await membership(tx, req)
      await lockInventory(tx)
      const issue = await tx.paymentCase.findUnique({ where: { id } })
      if (!issue) return missing()
      if (!requestKey.safeParse(req.get('Idempotency-Key')).success)
        return fail(400, 'INVALID_KEY', 'Kunci permintaan tidak valid.')
      const p = await tx.payment.findUnique({
        where: { reference: issue.reference },
        include: { primary: { include: { refund: true } }, order: true },
      })
      if (p && !(await claimKey(tx, req, 'resolvePaymentCase', p.orderId, { id, ...body })))
        return { ok: true }
      if (issue.resolvedAt)
        return issue.evidence === body.evidence && body.decision === 'CHECKED' ? { ok: true } : blocked()
      const now = this.now(),
        actor = req.current.userId!
      const otherBlocker = (primaryId: string) =>
        tx.paymentCase.findFirst({
          where: {
            reference: issue.reference,
            transactionId: { in: ['', primaryId] },
            id: { not: id },
            resolvedAt: null,
            kind: { in: ['MISMATCH', 'REVERSAL', 'SUSPICIOUS', 'IDENTITY_MISMATCH'] },
          },
          select: { id: true },
        })
      if (body.decision === 'CHECKED') {
        if (p?.status === 'REVIEW' && p.order.fulfillmentStatus !== 'CANCELLED') {
          // Closing a secondary issue never releases the payment hold. Keep
          // the last primary case for a verified RESTORE or REVERSED decision.
          if (
            !p.primaryId ||
            (issue.transactionId && issue.transactionId !== p.primaryId) ||
            !(await otherBlocker(p.primaryId))
          )
            return blocked()
        } else if (
          p &&
          (await tx.refund.count({
            where: { attempt: { orderId: p.orderId }, state: { not: 'CONFIRMED' } },
          }))
        )
          return blocked()
      } else if (
        p &&
        body.decision === 'REVERSED' &&
        issue.kind === 'REVERSAL' &&
        p.merchantId === this.gateway.merchant &&
        (await tx.refund.findFirst({ where: { attemptId: issue.transactionId, state: 'REVIEW' } }))
      ) {
        // A disputed refund can subsequently become a full refund externally.
        // Never send money here. Require proof for this exact transaction.
        const a = await tx.paymentAttempt.findFirst({
          where: { id: issue.transactionId, orderId: p.orderId },
          include: { refund: true },
        })
        if (
          !a?.refund ||
          a.status !== 'refund' ||
          a.amount !== p.amount ||
          a.verifiedAt < issue.createdAt ||
          now.getTime() - a.verifiedAt.getTime() > minute
        )
          return blocked()
        await confirmRefund(tx, p.orderId, a.refund, now, body.evidence, actor)
      } else {
        const a = p?.primary
        if (
          !p ||
          !a ||
          p.merchantId !== this.gateway.merchant ||
          p.status !== 'REVIEW' ||
          ['AWAITING_PAYMENT', 'CANCELLED'].includes(p.order.fulfillmentStatus) ||
          (issue.transactionId && a.id !== issue.transactionId) ||
          a.verifiedAt < issue.createdAt ||
          now.getTime() - a.verifiedAt.getTime() > minute
        )
          return blocked()
        if (body.decision === 'RESTORE') {
          if (
            a.refund ||
            a.status !== 'settlement' ||
            (a.fraud && a.fraud !== 'accept') ||
            (await otherBlocker(a.id))
          )
            return blocked()
          await transition(
            tx,
            p.orderId,
            now,
            'PAYMENT_RESTORED',
            'PAID',
            p.order.fulfillmentStatus,
            undefined,
            actor,
          )
        } else {
          if (!['chargeback', 'refund'].includes(a.status)) return blocked()
          if (a.status === 'refund') {
            // The provider has already returned the whole amount. This is
            // evidence for the report only, never a request to send funds.
            if (a.refund || a.amount !== p.amount) return blocked()
            await tx.refund.create({
              data: {
                attemptId: a.id,
                amount: a.amount,
                reason: 'EXTERNAL_REFUND',
                state: 'CONFIRMED',
                createdAt: now,
                confirmedAt: now,
                evidence: body.evidence,
              },
            })
          }
          const stage = p.order.fulfillmentStatus
          if (stage === 'OUT_FOR_DELIVERY' && !body.handover) return blocked()
          const delivered =
            stage === 'COMPLETED' || (stage === 'OUT_FOR_DELIVERY' && body.handover === 'DELIVERED')
          if (stage === 'OUT_FOR_DELIVERY')
            await audit(tx, req.requestId, 'COURIER_CHECK', actor, p.orderId, body.handover!)

          await transition(
            tx,
            p.orderId,
            now,
            a.status === 'refund' ? 'REFUND_CONFIRMED' : 'PAYMENT_CLOSED',
            a.status === 'refund' ? 'REFUNDED' : 'CANCELLED',
            delivered ? 'COMPLETED' : 'CANCELLED',
            undefined,
            actor,
          )
        }
      }
      await tx.paymentCase.update({
        where: { id },
        data: { resolvedBy: actor, resolvedAt: now, evidence: body.evidence },
      })
      // Finish the receipt once an unpaid order has no open question left. Money
      // found later still follows the late payment path into a refund.
      if (
        body.decision === 'CHECKED' &&
        p?.status === 'REVIEW' &&
        p.order.fulfillmentStatus === 'CANCELLED' &&
        !p.primaryId &&
        !(await tx.paymentCase.count({
          where: {
            reference: issue.reference,
            OR: [
              { resolvedAt: null },
              { kind: { notIn: ['DEADLINE_UNKNOWN', 'SESSION_UNKNOWN', 'STATUS_UNAVAILABLE'] } },
            ],
          },
        })) &&
        !(await tx.paymentAttempt.count({
          where: { orderId: p.orderId, status: { notIn: ['expire', 'cancel', 'deny', 'failure'] } },
        }))
      )
        await transition(tx, p.orderId, now, 'PAYMENT_EXPIRED', 'EXPIRED', 'CANCELLED', undefined, actor)
      await audit(tx, req.requestId, 'PAYMENT_RESOLVED', actor, id, body.decision)
      return { ok: true }
    })
  }
}
const minute = 60000
