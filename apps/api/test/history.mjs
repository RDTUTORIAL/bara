import { client, password } from './access.mjs'
import assert from 'node:assert/strict'
import { key, quote, payload } from './orders.mjs'

export async function historyTests(t, base, db, clock) {
  const original = client(base),
    one = client(base),
    two = client(base)
  await Promise.all([original.begin(), one.begin(), two.begin()])
  // Keep ten spare units even after earlier checkout and kitchen test cases.
  const used = await db.reservation.aggregate({ where: { status: { not: 'RELEASED' } }, _sum: { qty: true } })
  const capacity = 10 + (used._sum.qty ?? 0)
  await db.serviceSlot.updateMany({ data: { capacity } })
  await db.dailyLimit.updateMany({ data: { capacity } })
  const q = await quote(original)
  const { value: order } = await original.call(
    'POST',
    '/orders',
    { ...payload(q.id), note: 'Rahasia' },
    201,
    key(),
  )
  const path = '/orders/' + order.id
  const link = async () => (await original.call('POST', path + '/access-links', undefined, 201)).value.token
  const redeem = (c, token, status) => c.call('POST', '/guest-access', { token }, status)
  await t.test('recovery fences a delayed checkout and never discards a committed order', async () => {
    const resolve = (c, id, status = 200) => c.call('POST', '/quotes/' + id + '/resolve', undefined, status)
    const pending = await quote(original)
    await resolve(one, pending.id, 404)
    assert.equal((await resolve(original, pending.id)).value.orderId, null)
    assert.equal(
      (await original.call('POST', '/orders', payload(pending.id), 409, key())).value.code,
      'QUOTE_EXPIRED',
    )
    assert.equal((await resolve(original, q.id)).value.orderId, order.id)
    const racing = await quote(one)
    const [write, result] = await Promise.all([
      one.call('POST', '/orders', payload(racing.id), null, key()),
      resolve(one, racing.id),
    ])
    if (result.value.orderId === null) assert.equal(write.status, 409)
    else assert.equal(result.value.orderId, write.value.id)
    assert.deepEqual((await resolve(one, racing.id)).value, result.value)
  })
  await t.test(
    'owner-only history, opaque one-time links, replacement, expiry and read-only access',
    async () => {
      await original.call('GET', '/orders?limit=101', undefined, 400)
      const recover = '/orders?quoteId=' + q.id
      assert.equal((await original.call('GET', recover, undefined, 200)).value.items[0].id, order.id)
      assert.deepEqual((await one.call('GET', recover, undefined, 200)).value.items, [])
      const old = await link()
      const token = await link()
      await redeem(one, old, 400)
      assert.ok(!JSON.stringify(await db.accessLink.findMany()).includes(token))
      const clients = [one, two]
      const responses = await Promise.all(clients.map((c) => redeem(c, token, null)))
      assert.deepEqual(responses.map((r) => r.status).sort(), [200, 400])
      const reader = clients[responses.findIndex((r) => r.status === 200)]
      await redeem(reader, token, 400)
      const read = (await reader.call('GET', path, undefined, 200)).value
      assert.equal(read.readOnly, true)
      assert.deepEqual(read.allowedActions, [])
      for (const k of ['contact', 'address', 'note', 'quoteId']) assert.ok(!(k in read))
      assert.ok(
        !JSON.stringify((await reader.call('GET', '/orders', undefined, 200)).value).includes('Rahasia'),
      )
      await reader.call('POST', path + '/access-links', undefined, 404)
      await reader.call('POST', path + '/cancellations', { reason: 'CHANGE_PLANS' }, 404, key())
      const expired = await link()
      clock.set('17:31')
      await redeem(two, expired, 400)
    },
  )
  await t.test('guest grants rotate once, account history survives logout and paginates ties', async () => {
    const credentials = { email: 'test@example.org', password: password + '2' }
    const login = (c) => c.call('POST', '/sessions', credentials, 200)
    const next = client(base)
    await next.begin()
    await login(original)
    await login(next)
    await original.call('GET', path, undefined, 200)
    await next.call('GET', path, undefined, 404)
    await redeem(next, await link(), 403)
    const orders = []
    for (const c of [original, next]) {
      const own = await quote(c)
      const { value } = await c.call('POST', '/orders', payload(own.id), 201, key())
      orders.push(value.id)
      assert.deepEqual(value.allowedActions, ['CANCEL'])
      await c.call('POST', '/orders/' + value.id + '/access-links', undefined, 404)
    }
    await original.call('DELETE', '/sessions/current', undefined, 204)
    await original.begin()
    await login(original)
    await original.call('GET', path, undefined, 404)
    const page = (await original.call('GET', '/orders?limit=1', undefined, 200)).value
    const last = (await original.call('GET', '/orders?limit=1&cursor=' + page.nextCursor, undefined, 200))
      .value
    assert.equal(last.nextCursor, null)
    assert.deepEqual([...page.items, ...last.items].map((i) => i.id).sort(), orders.sort())
    await original.call('GET', '/orders/' + orders[1], undefined, 200)
  })
}
