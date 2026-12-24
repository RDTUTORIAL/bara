import { operationsTests } from './operations.mjs'
import { createHash, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { client, staff } from './access.mjs'
import { item, quote, payload, key } from './orders.mjs'
import { createApp } from '../dist/app.js'
export const sandbox = {
  serverKey: 'SB-Mid-server-' + 'x'.repeat(24),
  merchantId: 'TEST123',
  signatureSecret: 'test-signature-secret',
}
export const redirectUrl =
  'https://app.sandbox.midtrans.com/snap/v2/vtweb/c4f75ea5-5c1c-444c-9b78-f41e67fa31af'
export async function paymentTests(t, db, config, clock, now, staffOwner, employee, staffCashier) {
  await db.serviceSlot.updateMany({ data: { capacity: 100 } })
  await db.dailyLimit.updateMany({ data: { capacity: 100 } })
  clock.set('17:22')
  const calls = [],
    statuses = new Map()
  let lose = false
  let duringStatus
  const transport = async (url, options) => {
    assert.ok(
      url.startsWith('https://app.sandbox.midtrans.com/') ||
        url.startsWith('https://api.sandbox.midtrans.com/'),
    )
    assert.equal(options.redirect, 'error')
    assert.equal(
      options.headers.Authorization,
      'Basic ' + Buffer.from(sandbox.serverKey + ':').toString('base64'),
    )
    const body = options.body && JSON.parse(options.body)
    calls.push({ url, body })
    if (url.endsWith('/snap/v1/transactions')) {
      if (lose) throw new Error('lost response')
      return Response.json({ token: 'not stored', redirect_url: redirectUrl }, { status: 201 })
    }
    if (url.endsWith('/refund')) throw new Error('lost after send')
    const current = statuses.get(url.split('/').at(-2))
    if (duringStatus && url.endsWith('/' + duringStatus.reference + '/status')) {
      const f = duringStatus.run
      duringStatus = undefined
      await f()
    }
    if (current) return Response.json(current)
    return Response.json({ status_code: '404' }, { status: 404 })
  }
  let app = await createApp({ ...config, midtrans: sandbox }, now, transport)
  await app.listen(0, '127.0.0.1')
  try {
    let base = await app.getUrl()
    let buyer = client(base)
    const other = client(base)
    await buyer.begin()
    await other.begin()
    const make = async () =>
      (await buyer.call('POST', '/orders', payload((await quote(buyer, [item])).id), 201, key())).value
    const open = (c, id, status, h = key()) =>
      c.call('POST', '/orders/' + id + '/payment-session', undefined, status, h)
    await t.test('one hosted session under contention, no raw URL, only owner can open', async () => {
      const o = await make(),
        k = key()
      assert.ok(o.allowedActions.includes('OPEN_PAYMENT'))
      await open(other, o.id, 404)
      const token = (await buyer.call('POST', '/orders/' + o.id + '/access-links', undefined, 201)).value
        .token
      await other.call('POST', '/guest-access', { token }, 200)
      await open(other, o.id, 404)
      await open(buyer, o.id, 400, {})
      const results = await Promise.all([
        open(buyer, o.id, null, k),
        open(buyer, o.id, null, k),
        open(buyer, o.id, null),
      ])
      assert.ok(
        results.every((r) => [200, 202].includes(r.status)),
        JSON.stringify(results.map((r) => r.value.code)),
      )
      assert.equal((await open(buyer, o.id, 200, k)).value.redirectUrl, redirectUrl)
      assert.equal(calls.length, 1)
      const { transaction_details, expiry, page_expiry, callbacks } = calls[0].body
      assert.deepEqual(transaction_details, { order_id: o.number, gross_amount: o.total })
      assert.equal(expiry.duration, 15)
      assert.equal(page_expiry.duration, 15)
      assert.equal(callbacks.finish, config.shopOrigin + '/pesanan/' + o.id)
      const payment = await db.payment.findUniqueOrThrow({ where: { orderId: o.id } })
      assert.ok(payment.sessionCipher && !payment.sessionCipher.includes(redirectUrl))
      assert.ok(!(await buyer.call('GET', '/orders/' + o.id, undefined, 200)).value.redirectUrl)
      const another = await make()
      await open(buyer, another.id, 409, k)
      lose = true
      await open(buyer, another.id, 202)
      await open(buyer, another.id, 202)
      lose = false
      assert.equal(calls.length, 2)
    })
    buyer = client(base)
    await buyer.begin()
    const started = async () => {
      const o = await make()
      await open(buyer, o.id, 200)
      return o
    }
    const record = (o, overrides = {}) => ({
      transaction_id: randomUUID(),
      merchant_id: sandbox.merchantId,
      order_id: o.number,
      status_code: '200',
      currency: 'IDR',
      gross_amount: o.total + '.00',
      payment_type: 'qris',
      transaction_status: 'settlement',
      fraud_status: 'accept',
      settlement_time: '2026-12-16 16:22:00',
      ...overrides,
    })
    const set = (r) => {
      statuses.set(r.order_id, r)
      statuses.set(r.transaction_id, r)
      return r
    }
    async function notify(r, status = 200, signature) {
      const signature_key =
        signature ??
        createHash('sha512')
          .update(r.order_id + r.status_code + r.gross_amount + sandbox.signatureSecret)
          .digest('hex')
      const res = await fetch(base + '/api/v1/webhooks/midtrans', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...r, signature_key, private_data: 'remove' }),
      })
      assert.equal(res.status, status, 'notification ' + res.status)
    }
    const read = async (o) => (await buyer.call('GET', '/orders/' + o.id, undefined, 200)).value
    const tick = async () => app.get((await import('../dist/payments/worker.js')).PaymentWorker).tick()
    const held = async (o) => (await db.reservation.findFirstOrThrow({ where: { orderId: o.id } })).status
    let primary, extra, first
    await t.test('signed events are durable hints, GET Status alone can commit capacity once', async () => {
      first = await started()
      primary = record(first)
      await notify(primary, 403, '0'.repeat(128))
      assert.equal(await db.paymentEvent.count(), 0)
      await Promise.all([notify(primary), notify(primary)])
      assert.equal(await db.paymentEvent.count(), 1)
      assert.equal((await read(first)).paymentStatus, 'PENDING')
      set({ ...primary, transaction_status: 'pending' })
      await tick()
      assert.equal((await read(first)).paymentStatus, 'PENDING')
      set(primary)
      clock.set('17:23')
      await Promise.all([tick(), tick()])
      const paid = await read(first)
      assert.equal(paid.paymentStatus, 'PAID')
      assert.equal(paid.fulfillmentStatus, 'AWAITING_ACCEPTANCE')
      assert.equal(await held(first), 'COMMITTED')
      assert.ok(!paid.allowedActions.includes('OPEN_PAYMENT'))
      await notify(set(record(first, { transaction_status: 'deny' })))
      await tick()
      assert.equal((await read(first)).version, 2)
      extra = set(record(first))
      await notify(extra)
      await tick()
      const over = await read(first)
      assert.equal(over.paymentStatus, 'PAID')
      assert.equal(over.additionalRefundStatus, 'REFUND_PENDING')
      assert.equal((await db.refund.findFirstOrThrow()).attemptId, extra.transaction_id)
      assert.equal(
        (await db.payment.findUniqueOrThrow({ where: { orderId: first.id } })).primaryId,
        primary.transaction_id,
      )
    })
    await t.test('unknown, mismatch and fraud cannot fund an order', async () => {
      const unknown = record({ total: 50000, number: 'BR-0000000000000000' })
      await notify(unknown)
      assert.ok(await db.paymentCase.findFirst({ where: { reference: unknown.order_id } }))
      for (const bad of [
        { gross_amount: '12.00' },
        { merchant_id: 'other' },
        { currency: 'USD' },
        { fraud_status: 'challenge' },
      ]) {
        const o = await started()
        await notify(set(record(o, { ...bad, settlement_time: '2026-12-16 16:23:00' })))
        await tick()
        assert.equal((await read(o)).paymentStatus, 'REVIEW')
        assert.ok(await db.paymentCase.findFirst({ where: { reference: o.number } }))
      }
    })
    let late
    await t.test('cancel racing settlement becomes a refund, never revives the order', async () => {
      const o = await started()
      const r = set(record(o, { transaction_status: 'pending', payment_type: 'bank_transfer' }))
      await buyer.call('POST', '/orders/' + o.id + '/cancellations', { reason: 'CHANGE_PLANS' }, 200, key())
      await tick()
      assert.ok(calls.some((c) => c.url.endsWith('/' + r.transaction_id + '/cancel')))
      late = set({
        ...r,
        transaction_status: 'settlement',
        settlement_time: '2026-12-16 16:23:00',
        payment_type: 'bank_transfer',
      })
      await notify(late)
      await tick()
      assert.equal((await read(o)).paymentStatus, 'REFUND_PENDING')
      assert.equal((await read(o)).fulfillmentStatus, 'CANCELLED')
      assert.equal(await held(o), 'RELEASED')
    })
    await t.test('404 and abandoned leases recover, expiry waits at most five minutes', async () => {
      const o = await started(),
        onTime = await started()
      await db.payment.update({
        where: { orderId: o.id },
        data: { leaseId: 'stopped', leaseUntil: new Date(now().getTime() + 15000) },
      })
      clock.set('17:38')
      await tick()
      assert.equal(await held(o), 'HELD')
      assert.ok(!(await read(o)).allowedActions.includes('OPEN_PAYMENT'))
      set(record(onTime, { settlement_time: '2026-12-16 16:37:58' }))
      clock.set('17:39')
      await tick()
      assert.equal((await read(onTime)).paymentStatus, 'PAID')
      clock.set('17:43')
      await tick()
      assert.equal((await read(o)).paymentStatus, 'REVIEW')
      assert.equal(await held(o), 'RELEASED')
      // An abandoned Snap page never gets a provider transaction. Back off instead of polling forever.
      const gaps = []
      for (let i = 0; i < 12; i++) {
        const { nextCheckAt } = await db.payment.findUniqueOrThrow({ where: { orderId: o.id } })
        gaps.push((nextCheckAt - now()) / 60000)
        await db.payment.update({ where: { orderId: o.id }, data: { nextCheckAt: now() } })
        await tick()
      }
      assert.deepEqual(gaps.slice(0, 4), [2, 4, 8, 16])
      assert.equal(gaps.at(-1), 720)
      assert.deepEqual(
        (await db.paymentCase.findMany({ where: { reference: o.number } })).map((c) => c.kind),
        ['DEADLINE_UNKNOWN'],
      )
      // A failed read after a new notification must be retried soon, not after the old backoff.
      const lost = record(o, { settlement_time: '2026-12-16 16:39:00' })
      await notify(lost)
      await tick()
      const retry = await db.payment.findUniqueOrThrow({ where: { orderId: o.id } })
      assert.ok(retry.nextCheckAt - now() <= 120000)
      await notify(set(record(o, { settlement_time: '2026-12-16 16:39:00' })))
      await tick()
      assert.equal((await read(o)).paymentStatus, 'REFUND_PENDING')
      assert.equal(await held(o), 'RELEASED')
    })
    await t.test(
      'retry a lost status by transaction ID even if the merchant reference is unavailable',
      async () => {
        const o = await started()
        const paid = record(o, { settlement_time: '2026-12-16 16:43:00' })
        await notify(paid)
        await tick()
        assert.equal((await read(o)).paymentStatus, 'PENDING')
        statuses.set(paid.transaction_id, paid)
        clock.set('17:44')
        await tick()
        assert.equal((await read(o)).paymentStatus, 'PAID')
        await notify(set({ ...paid, transaction_status: 'partial_refund' }))
        await tick()
        assert.equal((await read(o)).paymentStatus, 'REVIEW')
        assert.equal(await db.refund.count({ where: { attemptId: paid.transaction_id } }), 0)
      },
    )
    const owner = client(base, staff),
      cook = client(base, staff)
    Object.assign(owner.state, staffOwner.state)
    Object.assign(cook.state, employee.state)
    const refunds = '/staff/refunds'
    const cases = '/staff/payments/cases'
    const lookup = async (id) =>
      (await owner.call('GET', refunds, undefined, 200)).value.items.find((x) => x.attemptId === id)
    const approve = (r, expected = 202, k = key()) =>
      owner.call('POST', refunds + '/' + r.id + '/approvals', undefined, expected, k)
    await t.test('only a recently verified owner may approve one full refund per transaction', async () => {
      await cook.call('GET', refunds, undefined, 403)
      await cook.call('GET', cases, undefined, 403)
      const r = await lookup(extra.transaction_id)
      assert.equal(r.state, 'REQUESTED')
      assert.equal(r.amount, first.total)
      assert.ok(!JSON.stringify(r).includes('0812'))
      const path = '/staff/orders/' + first.id + '/refunds'
      const body = { attemptId: r.attemptId, reason: 'OVERPAYMENT' }
      await owner.call('POST', path, { ...body, amount: 1 }, 400, key())
      await owner.call('POST', path, body, 400, {})
      assert.equal((await owner.call('POST', path, body, 200, key())).value.id, r.id)
      await cook.call('POST', refunds + '/' + r.id + '/approvals', undefined, 403, key())
      await db.session.updateMany({
        where: { staff: true },
        data: { reauthenticatedAt: new Date(Date.now() - 301000) },
      })
      assert.equal((await approve(r, 403)).value.code, 'REAUTH_REQUIRED')
      await db.session.updateMany({ where: { staff: true }, data: { reauthenticatedAt: new Date() } })
      const k = key()
      await Promise.all([approve(r, 202, k), approve(r, 202, k)])
      await tick()
      const sent = calls.filter((c) => c.url.endsWith('/refund'))
      assert.equal(sent.length, 1)
      assert.equal(sent[0].body.refund_key, r.id)
      assert.equal(sent[0].body.amount, first.total)
      assert.ok(sent[0].url.endsWith('/' + extra.transaction_id + '/refund'))
      assert.equal((await lookup(extra.transaction_id)).state, 'SUBMITTED')
      assert.equal((await read(first)).additionalRefundStatus, 'REFUND_PENDING')
      clock.set('17:45')
      await tick()
      assert.equal(calls.filter((c) => c.url.endsWith('/refund')).length, 1)
      await notify(set({ ...extra, transaction_status: 'refund', refund_amount: extra.gross_amount }))
      await tick()
      const receipt = await read(first)
      assert.equal(receipt.additionalRefundStatus, 'REFUNDED')
      assert.equal(receipt.paymentStatus, 'PAID')
      assert.equal((await lookup(extra.transaction_id)).state, 'CONFIRMED')
      await approve(r, 202, k)
      await tick()
      assert.equal(calls.filter((c) => c.url.endsWith('/refund')).length, 1)
    })
    await t.test('manual transfer evidence and primary refund are scoped to the correct order', async () => {
      const r = await lookup(late.transaction_id)
      const path = refunds + '/' + r.id + '/manual-confirmations'
      await owner.call('POST', path, { evidence: 'BANK-1234' }, 409, key())
      await approve(r)
      await tick()
      assert.equal((await lookup(late.transaction_id)).state, 'MANUAL')
      await owner.call('POST', path, { evidence: '' }, 400, key())
      await owner.call('POST', path, { evidence: 'BANK-1234' }, 200, key())
      assert.equal((await lookup(late.transaction_id)).state, 'CONFIRMED')
      assert.equal((await read({ id: r.orderId })).paymentStatus, 'REFUNDED')
      const path2 = '/staff/orders/' + first.id + '/refunds'
      const body = { attemptId: primary.transaction_id, reason: 'ORDER_CANCELLED' }
      await owner.call('POST', path2, { ...body, attemptId: r.attemptId }, 404, key())
      const k = key()
      const requested = (await owner.call('POST', path2, body, 200, k)).value
      await owner.call('POST', path2, { ...body, reason: 'OVERPAYMENT' }, 409, k)
      assert.equal((await read(first)).paymentStatus, 'REFUND_PENDING')
      assert.equal(await held(first), 'RELEASED')
      await approve(requested)
      await notify(set({ ...primary, transaction_status: 'partial_refund' }))
      await tick()
      assert.equal((await read(first)).paymentStatus, 'REVIEW')
      assert.equal((await lookup(primary.transaction_id)).state, 'REVIEW')
      assert.equal(calls.filter((c) => c.url.endsWith('/refund')).length, 1)
      const issue = (await owner.call('GET', cases, undefined, 200)).value.items.find(
        (i) => i.transactionId === primary.transaction_id,
      )
      assert.ok(issue)
      await owner.call(
        'POST',
        cases + '/' + issue.id + '/resolutions',
        { decision: 'RESTORE', evidence: 'TEST-1234' },
        409,
        key(),
      )
    })
    const resolve = (issue, status = 200) =>
      owner.call(
        'POST',
        cases + '/' + issue.id + '/resolutions',
        { decision: 'REVERSED', evidence: 'BANK-7890' },
        status,
        key(),
      )
    const findCase = async (id) =>
      (await owner.call('GET', cases, undefined, 200)).value.items.find(
        (i) => i.transactionId === id && i.kind === 'REVERSAL',
      )
    await t.test(
      'full proof after partial refund settles the reviewed obligation without sending again',
      async () => {
        const issue = await findCase(primary.transaction_id)
        await resolve(issue, 409)
        await notify(set({ ...primary, transaction_status: 'refund', refund_amount: primary.gross_amount }))
        await tick()
        await resolve(issue)
        assert.equal((await read(first)).paymentStatus, 'REFUNDED')
        assert.equal((await lookup(primary.transaction_id)).state, 'CONFIRMED')
        assert.equal(await findCase(primary.transaction_id), undefined)
        assert.equal(calls.filter((c) => c.url.endsWith('/refund')).length, 1)
      },
    )
    buyer = client(base)
    await buyer.begin()
    const currentPaid = (o) => record(o, { settlement_time: '2026-12-16 16:45:00' })
    await t.test('same chargeback does not reopen a resolved case or erase its evidence', async () => {
      const o = await started(),
        r = set(currentPaid(o))
      await notify(r)
      await tick()
      await notify(set({ ...r, transaction_status: 'chargeback' }))
      await tick()
      const issue = await findCase(r.transaction_id)
      await resolve(issue)
      const version = (await read(o)).version
      await db.payment.update({ where: { orderId: o.id }, data: { nextCheckAt: now() } })
      await tick()
      assert.equal((await read(o)).version, version)
      assert.equal(
        (await db.paymentCase.findUniqueOrThrow({ where: { id: issue.id } })).evidence,
        'BANK-7890',
      )
      assert.equal(await findCase(r.transaction_id), undefined)
      assert.equal(await held(o), 'RELEASED')
      await notify(set({ ...r, transaction_status: 'partial_chargeback' }))
      await tick()
      assert.notEqual((await findCase(r.transaction_id)).id, issue.id)
      assert.equal(
        (await db.paymentCase.findUniqueOrThrow({ where: { id: issue.id } })).evidence,
        'BANK-7890',
      )
    })
    await t.test(
      'a ninth queued attempt can fund the order before the first batch releases capacity',
      async () => {
        const o = await started()
        for (let j = 0; j < 8; j++) {
          const r = set(record(o, { transaction_status: 'expire' }))
          await notify(r)
          await db.paymentEvent.updateMany({
            where: { transactionId: r.transaction_id },
            data: { receivedAt: new Date(now().getTime() - 1000) },
          })
        }
        const paid = currentPaid(o)
        statuses.set(paid.transaction_id, paid)
        await notify(paid)
        await tick()
        assert.equal((await read(o)).paymentStatus, 'PAID')
        assert.equal(await held(o), 'COMMITTED')
      },
    )
    await t.test(
      'a webhook during GET is included before closing, 404 only retries the missing attempt',
      async () => {
        const o = await started(),
          expired = set(record(o, { transaction_status: 'expire' }))
        await notify(expired)
        const paid = currentPaid(o)
        statuses.set(paid.transaction_id, paid)
        duringStatus = { reference: o.number, run: () => notify(paid) }
        await tick()
        assert.equal((await read(o)).paymentStatus, 'PAID')
        const other = await started()
        const missing = record(other),
          good = set(currentPaid(other))
        await notify(good)
        await notify(missing)
        await tick()
        assert.equal(
          (await db.paymentEvent.findFirstOrThrow({ where: { transactionId: good.transaction_id } })).result,
          'CHECKED',
        )
        assert.equal(
          (await db.paymentEvent.findFirstOrThrow({ where: { transactionId: missing.transaction_id } }))
            .result,
          'RETRY',
        )
        const checked = await db.payment.findUniqueOrThrow({ where: { orderId: other.id } })
        assert.ok(checked.nextCheckAt - now() <= 120000, 'an unverified second payment is retried soon')
      },
    )
    await t.test('on-time settlement takes priority over a late result from the reference', async () => {
      const o = await started()
      const good = record(o, { settlement_time: '2026-12-16 16:59:00' })
      const late = set(record(o, { settlement_time: '2026-12-16 17:00:30' }))
      statuses.set(good.transaction_id, good)
      await notify(good)
      clock.set('18:01')
      await tick()
      assert.equal((await read(o)).paymentStatus, 'PAID')
      assert.equal((await lookup(late.transaction_id)).reason, 'OVERPAYMENT')
      assert.equal(
        (await db.payment.findUniqueOrThrow({ where: { orderId: o.id } })).primaryId,
        good.transaction_id,
      )
    })
    await t.test(
      'pending charges expire at the provider and definitive failure releases the hold',
      async () => {
        const o = await started()
        const r = set(record(o, { transaction_status: 'pending' }))
        clock.set('18:16')
        await tick()
        assert.ok(calls.some((c) => c.url.endsWith('/' + r.transaction_id + '/expire')))
        assert.equal(await held(o), 'HELD')
        await notify(set({ ...r, transaction_status: 'expire' }))
        await tick()
        const result = await read(o)
        assert.equal(result.paymentStatus, 'EXPIRED')
        assert.equal(await held(o), 'RELEASED')
        assert.equal(result.fulfillmentStatus, 'CANCELLED')
      },
    )
    await t.test('closing an abandoned payment finishes the receipt, late money still becomes a refund', async () => {
      const o = await started()
      await db.payment.update({
        where: { orderId: o.id },
        data: { payBy: new Date(now().getTime() - 360000) },
      })
      await tick()
      assert.equal((await read(o)).paymentStatus, 'REVIEW')
      const issue = (await owner.call('GET', cases, undefined, 200)).value.items.find(
        (i) => i.reference === o.number,
      )
      const body = { decision: 'CHECKED', evidence: 'BARA-1234' }
      await owner.call('POST', cases + '/' + issue.id + '/resolutions', body, 200, key())
      const closed = await read(o)
      assert.equal(closed.paymentStatus, 'EXPIRED')
      assert.equal(closed.fulfillmentStatus, 'CANCELLED')
      assert.equal(await held(o), 'RELEASED')
      await notify(set(record(o, { settlement_time: '2026-12-16 17:16:00' })))
      await tick()
      assert.equal((await read(o)).paymentStatus, 'REFUND_PENDING')
    })
    // Run the next shift in a fresh process scope. Persist sessions and orders,
    // keep the real per-IP limits on Snap creation in both suites.
    await app.close()
    app = await createApp({ ...config, midtrans: sandbox }, now, transport)
    await app.listen(0, '127.0.0.1')
    base = await app.getUrl()
    function resume(previous) {
      const next = client(base, staff)
      Object.assign(next.state, previous.state)
      return next
    }
    await operationsTests(t, {
      base,
      db,
      clock,
      now,
      owner: resume(owner),
      cook: resume(cook),
      cashier: resume(staffCashier),
      record,
      set,
      notify,
      tick,
      held,
    })
  } finally {
    clock.set('17:21')
    await app.close()
  }
}
