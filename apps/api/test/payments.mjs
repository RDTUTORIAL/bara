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
  const calls = []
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
    return Response.json({ status_code: '404' }, { status: 404 })
  }
  const app = await createApp({ ...config, midtrans: sandbox }, now, transport)
  await app.listen(0, '127.0.0.1')
  try {
    const base = await app.getUrl(),
      buyer = client(base),
      other = client(base)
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
  } finally {
    clock.set('17:21')
    await app.close()
  }
}
