import { prepareRefund, sendRefund } from './refunds.js'
import type { Refund } from '../generated/prisma/client.js'
import { Inject, Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { CLOCK } from '../catalog/controller.js'
import { Database } from '../database.js'
import { lockInventory, expireOrders } from '../orders/inventory.js'
import { Midtrans } from './midtrans.js'
import { apply, settlementRank, verified, type Observation } from './verify.js'
import { incident, review, transition } from './state.js'

const minute = 60000
@Injectable()
export class PaymentWorker {
  constructor(
    @Inject(Database) private db: Database,
    @Inject(Midtrans) private gateway: Midtrans,
    @Inject(CLOCK) private now: () => Date,
  ) {}
  private running = false
  async tick() {
    if (this.running || !this.gateway.merchant) return
    this.running = true
    try {
      await expireOrders(this.db, this.now())
      // Bound the work per sweep even when a merchant is unavailable.
      for (let batch = 0; batch < 10; batch++) {
        const results = await Promise.all([this.processOne(), this.processOne()])
        if (!results.some(Boolean)) break
      }
    } finally {
      this.running = false
    }
  }

  private async claim() {
    return this.db.$transaction(async (tx) => {
      await lockInventory(tx)
      const now = this.now()
      const p = await tx.payment.findFirst({
        where: {
          merchantId: this.gateway.merchant,
          nextCheckAt: { lte: now },
          OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }],
        },
        orderBy: { nextCheckAt: 'asc' },
        include: { attempts: true, order: { select: { createdAt: true } } },
      })
      if (!p?.reference) return null
      const events = await tx.paymentEvent.findMany({
        where: { reference: p.reference, result: { in: ['QUEUED', 'RETRY'] } },
        take: 8,
        orderBy: [{ result: 'asc' }, { receivedAt: 'asc' }],
      })
      const leaseId = randomUUID()
      await tx.payment.update({
        where: { orderId: p.orderId },
        data: {
          leaseId,
          leaseUntil: new Date(now.getTime() + 90000),
          ...(p.sessionState === 'CREATING' && { sessionState: 'UNKNOWN' }),
        },
      })
      return { p, reference: p.reference, events, leaseId }
    })
  }

  private async processOne() {
    const job = await this.claim()
    if (!job) return false
    const { p, reference, events, leaseId } = job
    const ids = new Set(
      [...events.map((e) => e.transactionId), ...p.attempts.map((a) => a.id)].filter((v): v is string => !!v),
    )
    const seen = new Map<string, Observation>()
    const mismatches: string[] = []
    let failed = false,
      missing = false
    const check = async (id?: string) => {
      try {
        const raw = await this.gateway.status(id ?? reference)
        if (!raw) {
          missing = true
          return
        }
        const r = verified(p, raw, id)
        if (!r) {
          mismatches.push(id ?? '')
          return
        }
        seen.set(r.transaction_id, r)
      } catch {
        failed = true
      }
    }
    // Query the merchant reference too, to discover missing webhooks.
    await check()
    const referenceMissing = missing
    missing = false
    for (const id of ids) if (!seen.has(id)) await check(id)
    missing = missing || referenceMissing
    const close: string[] = []
    const dispatch: Refund[] = []
    await this.db.$transaction(async (tx) => {
      await lockInventory(tx)
      const now = this.now()
      const current = await tx.payment.findFirst({ where: { orderId: p.orderId, leaseId } })
      if (!current) return
      const where = { orderId: p.orderId }
      // Resolve each event separately. An unrelated 404 must not starve new
      // events or move a successfully verified attempt back to RETRY.
      const results = { CHECKED: [] as string[], QUARANTINED: [] as string[], RETRY: [] as string[] }
      for (const event of events) {
        const id = event.transactionId
        if (mismatches.includes(id ?? '')) results.QUARANTINED.push(event.fingerprint)
        else if (id ? seen.has(id) : !referenceMissing && seen.size > 0)
          results.CHECKED.push(event.fingerprint)
        else results.RETRY.push(event.fingerprint)
      }
      for (const [result, fingerprints] of Object.entries(results)) {
        if (fingerprints.length)
          await tx.paymentEvent.updateMany({ where: { fingerprint: { in: fingerprints } }, data: { result } })
      }
      // This count, under the inventory lock, also includes notifications that
      // arrived after we claimed the job, while GET Status was in flight.
      const queued = await tx.paymentEvent.count({ where: { reference, result: 'QUEUED' } })
      const retry = await tx.paymentEvent.count({ where: { reference, result: 'RETRY' } })
      const moreAttempts = !!(queued || retry || failed || missing)
      if (current.sessionState === 'UNKNOWN') await incident(tx, reference, '', 'SESSION_UNKNOWN', now)
      for (const id of mismatches) await review(tx, current, id, 'MISMATCH', now)
      const ordered = [...seen.values()].sort(
        (a, b) => settlementRank(a, p.order.createdAt, now) - settlementRank(b, p.order.createdAt, now),
      )
      for (const r of ordered) await apply(tx, p.orderId, r, now, moreAttempts)
      if (!moreAttempts && !mismatches.length) {
        for (const r of seen.values()) {
          const refund = await prepareRefund(tx, p.orderId, r, now)
          if (refund) dispatch.push(refund)
        }
      }
      const latest = await tx.payment.findUniqueOrThrow({ where })
      const statuses = [...seen.values()].map((r) => r.transaction_status)
      const complete = !moreAttempts && !mismatches.length && seen.size > 0
      if (
        latest.status === 'PENDING' &&
        complete &&
        statuses.every((s) => ['expire', 'cancel', 'deny', 'failure'].includes(s)) &&
        (latest.payBy <= now || statuses.every((s) => ['expire', 'cancel'].includes(s)))
      ) {
        const final = statuses.includes('expire')
          ? 'EXPIRED'
          : statuses.includes('cancel')
            ? 'CANCELLED'
            : 'FAILED'
        await transition(tx, p.orderId, now, 'PAYMENT_CLOSED', final, 'CANCELLED')
      }
      if (latest.status === 'CANCELLED' || latest.payBy <= now) {
        for (const r of seen.values()) if (r.transaction_status === 'pending') close.push(r.transaction_id)
      }
      const failures = failed || retry || (missing && !seen.size) ? current.failures + 1 : 0
      // A 404 with no known transaction is an unused Snap page, not a lost payment.
      if (failures === 5 && (failed || retry || (p.attempts.length && current.status !== 'PENDING')))
        await incident(tx, reference, '', 'STATUS_UNAVAILABLE', now)
      const pending = latest.status === 'PENDING'
      const unconfirmed = await tx.refund.findMany({
        where: { state: { in: ['APPROVED', 'SUBMITTED'] }, attempt: { orderId: p.orderId } },
      })
      for (const r of unconfirmed)
        if (r.sentAt && now.getTime() - r.sentAt.getTime() > 10 * minute)
          await incident(tx, reference, r.attemptId, 'REFUND_UNKNOWN', now)
      // Owner decisions need a check from the last minute, so keep open disputes fresh.
      // With no transaction to verify, back off. A notification resets the schedule.
      const disputed =
        latest.status === 'REVIEW' &&
        seen.size + mismatches.length > 0 &&
        (await tx.paymentCase.count({ where: { reference, resolvedAt: null } })) > 0
      const delay =
        pending || close.length || unconfirmed.length || disputed
          ? minute
          : failures
            ? Math.min(2 ** Math.min(failures, 10), 720) * minute
            : latest.status === 'REFUND_PENDING'
              ? minute * 5
              : minute * 1440
      const nextCheckAt = queued
        ? now
        : new Date(
            Math.min(
              now.getTime() + delay,
              pending && now < latest.payBy ? latest.payBy.getTime() : Infinity,
            ),
          )
      await tx.payment.update({
        where,
        data: { nextCheckAt, failures, leaseUntil: null, leaseId: null, lastCheckAt: now },
      })
    })
    for (const refund of dispatch) await sendRefund(this.db, this.gateway, refund, reference, this.now())
    for (const id of close) {
      try {
        await this.gateway.close(id, p.status === 'CANCELLED' ? 'cancel' : 'expire')
      } catch {
        /* The next GET Status confirms the result before another attempt. */
      }
    }
    return true
  }
}
