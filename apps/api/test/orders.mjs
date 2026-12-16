import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { client } from './access.mjs'

export const key = () => ({ 'idempotency-key': randomBytes(16).toString('hex') })
const contact = { name: 'Made Uji', phone: '0812 3456 7890' }
export const payload = (quoteId, address) => ({ quoteId, contact, address, paymentMethod: 'SNAP' })
export const item = { slug: 'matah', sizeCm: 28, extras: [], qty: 1 }
export async function quote(c, items = [item], fulfillment = { mode: 'PICKUP', slotId: 'ASAP' }) {
  return (await c.call('POST', '/quotes', { items, fulfillment }, 201)).value
}
export async function orderTests(t, base, db, owner, clock) {
  const a = client(base),
    b = client(base)
  await a.begin()
  await b.begin()
  clock.set('17:01')
  await db.deliveryZone.update({ where: { code: 'canggu' }, data: { active: true } })
  await db.storeSettings.update({ where: { id: 1 }, data: { paused: false } })
  const store = (await owner.call('GET', '/staff/store', undefined, 200)).value
  const update = (plan) =>
    owner.call('PATCH', '/staff/store', { plan: { day: store.day, hours: [], limits: [], ...plan } }, 409, {
      'if-match': '"' + store.version + '"',
    })
  await t.test('atomic order, normalized contact, snapshot, duplicate keys and cancellation', async () => {
    const q = await quote(a, [{ ...item, extras: ['basil'], qty: 2 }], {
      mode: 'DELIVERY',
      zone: 'canggu',
      slotId: 'ASAP',
    })
    const body = payload(q.id, 'Jalan Pantai Canggu 23')
    const headers = key()
    const post = (data, status, h = headers) => a.call('POST', '/orders', data, status, h)
    await post(body, 400, {})
    await post(body, 403, { ...headers, 'x-csrf-token': '' })
    await b.call('POST', '/orders', body, 404, key())
    for (const bad of [
      { total: 10 },
      { userId: 'fake' },
      { address: '' },
      { contact: { ...contact, phone: '1' } },
      { paymentMethod: 'CASH' },
    ])
      await post({ ...body, ...bad }, 400)
    const concurrent = await Promise.all([post(body, null), post(body, null), post(body, null, key())])
    const created = concurrent.find((r) => r.status === 201)
    assert.ok(created, JSON.stringify(concurrent.map((r) => [r.status, r.value.code])))
    const order = created.value
    const path = '/orders/' + order.id
    assert.equal(created.headers.get('location'), '/api/v1' + path)
    assert.match(order.number, /^BR-/)
    assert.equal(order.total, 235000)
    assert.equal(order.contact.phone, '+6281234567890')
    assert.equal(order.fulfillmentStatus, 'AWAITING_PAYMENT')
    assert.equal(order.paymentStatus, 'PENDING')
    assert.equal(order.payBy, '2026-12-16T09:16:00.000Z')
    for (const response of concurrent) {
      if (response.status === 202) assert.ok(response.headers.get('retry-after'))
      else assert.equal(response.value.id, order.id)
    }
    assert.equal((await post(body, 201)).value.id, order.id)
    assert.equal((await post({ ...body, address: 'Jalan yang lain 20' }, 409)).value.code, 'KEY_REUSED')
    assert.equal(await db.order.count(), 1)
    assert.equal(await db.reservation.count({ where: { status: 'HELD' } }), 1)
    const stored = await db.order.findFirstOrThrow()
    assert.equal(stored.kitchenSlotId.toISOString(), '2026-12-16T09:00:00.000Z')
    assert.equal(stored.prepStartAt.toISOString(), '2026-12-16T09:30:00.000Z')
    assert.equal(stored.slotId.toISOString(), '2026-12-16T10:00:00.000Z')
    await update({ hours: [{ hour: 17, capacity: 1 }] })
    await update({ limits: [{ slug: 'matah', capacity: 1 }] })
    await db.product.update({ where: { slug: 'matah' }, data: { name: 'Baru', version: { increment: 1 } } })
    assert.equal((await a.call('GET', path, undefined, 200)).value.items[0].name, 'Matah')
    await b.call('GET', path, undefined, 404)
    const cancel = path + '/cancellations'
    const reason = { reason: 'CHANGE_PLANS' }
    await b.call('POST', cancel, reason, 404, key())
    const cancelKey = key()
    const result = await a.call('POST', cancel, reason, 200, cancelKey)
    assert.equal(result.value.paymentStatus, 'CANCELLED')
    assert.equal(result.value.fulfillmentStatus, 'CANCELLED')
    assert.equal(result.value.history.length, 2)
    assert.deepEqual((await a.call('POST', cancel, reason, 200, cancelKey)).value, result.value)
    assert.equal(await db.reservation.count({ where: { status: 'RELEASED' } }), 1)
    assert.equal((await post(body, 201)).value.fulfillmentStatus, 'CANCELLED')
    await db.product.update({ where: { slug: 'matah' }, data: { name: 'Matah' } })
  })
  await t.test('last daily unit shared across sizes, exact expiry and no double release', async () => {
    await db.dailyLimit.updateMany({ where: { productSlug: 'matah' }, data: { capacity: 1 } })
    const buyers = [a, b]
    const quotes = await Promise.all(buyers.map((c, i) => quote(c, [{ ...item, sizeCm: i ? 33 : 28 }])))
    const responses = await Promise.all(
      buyers.map((c, i) => c.call('POST', '/orders', payload(quotes[i].id), null, key())),
    )
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409])
    const index = responses.findIndex((r) => r.status === 201)
    const winner = responses[index].value
    assert.equal(responses[1 - index].value.code, 'OUT_OF_STOCK')
    assert.equal(
      (await a.call('GET', '/catalog', undefined, 200)).value.items.find((p) => p.slug === 'matah').available,
      false,
    )
    clock.set('17:16')
    const path = '/orders/' + winner.id
    const { expireOrders } = await import('../dist/orders/inventory.js')
    const now = new Date('2026-12-16T09:16:00Z')
    await Promise.all([
      expireOrders(db, now),
      expireOrders(db, now),
      buyers[index].call('POST', path + '/cancellations', { reason: 'CHANGE_PLANS' }, 409, key()),
    ])
    const expired = (await buyers[index].call('GET', path, undefined, 200)).value
    assert.equal(expired.paymentStatus, 'EXPIRED')
    assert.equal(expired.history.length, 2)
    assert.equal(await db.reservation.count({ where: { status: 'HELD' } }), 0)
    assert.equal(
      (await a.call('GET', '/catalog', undefined, 200)).value.items.find((p) => p.slug === 'matah').available,
      true,
    )
  })
  await t.test('shared kitchen hour, stale price and expired quote leave no partial writes', async () => {
    await db.serviceSlot.updateMany({ data: { capacity: 1 } })
    const q = await quote(a)
    await a.call('POST', '/orders', payload(q.id, 'Tidak boleh ada alamat'), 400, key())
    await db.product.update({ where: { slug: 'matah' }, data: { version: { increment: 1 } } })
    assert.equal((await a.call('POST', '/orders', payload(q.id), 409, key())).value.code, 'PRICE_CHANGED')
    const late = await quote(a)
    clock.set('17:21')
    assert.equal((await a.call('POST', '/orders', payload(late.id), 409, key())).value.code, 'QUOTE_EXPIRED')
    const buyers = [a, b]
    const quotes = await Promise.all(
      buyers.map((c, i) => quote(c, [{ ...item, slug: i ? 'bianca' : 'pedas' }])),
    )
    const responses = await Promise.all(
      buyers.map((c, i) => c.call('POST', '/orders', payload(quotes[i].id), null, key())),
    )
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409])
    assert.equal(responses.find((r) => r.status === 409).value.code, 'SLOT_FULL')
    assert.equal(await db.payment.count(), 3)
    assert.equal(await db.order.count(), 3)
    assert.equal(await db.reservation.count({ where: { status: 'HELD' } }), 1)
  })
}
