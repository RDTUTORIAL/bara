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
export async function paymentTests(t, db, config, clock, now, staffOwner, employee) {
  await db.serviceSlot.updateMany({ data: { capacity: 100 } })
  await db.dailyLimit.updateMany({ data: { capacity: 100 } })
  clock.set('17:22')
  const calls = [],
    statuses = new Map()
  let lose = false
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
    const current = statuses.get(url.split('/').at(-2))
    if (current) return Response.json(current)
    return Response.json({ status_code: '404' }, { status: 404 })
  }
  const app = await createApp({ ...config, midtrans: sandbox }, now, transport)
  await app.listen(0, '127.0.0.1')
  try {
    const base = await app.getUrl()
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
  } finally {
    clock.set('17:21')
    await app.close()
  }
}
