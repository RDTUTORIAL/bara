import assert from 'node:assert/strict'
import { client } from './access.mjs'
import { menuTests } from './menu.mjs'

export async function quoteTests(base, db, owner, kitchen, clock) {
  const a = client(base),
    b = client(base)
  const match = { 'If-Match': '"1"' }
  const regular = { slug: 'margherita', sizeCm: 28, extras: [], qty: 1 }
  const recipe = {
    slug: 'racik',
    sizeCm: 28,
    recipe: { base: 'tomato', cheese: 'double', toppings: ['basil', 'salami'] },
    qty: 1,
  }
  const delivery = { mode: 'DELIVERY', zone: 'canggu', slotId: 'ASAP' }
  const pickup = { mode: 'PICKUP', slotId: 'ASAP' }
  const issue = async (items = [regular], fulfillment = delivery, status = 201) =>
    (await a.call('POST', '/quotes', { items, fulfillment }, status)).value
  const check = async (q, status = 200, c = a) =>
    (await c.call('POST', '/quotes/' + q.id + '/confirm', undefined, status)).value
  const catalog = (await a.call('GET', '/catalog', undefined, 200)).value
  assert.equal(catalog.items.length, 5)
  assert.equal(a.state.cookie, '')
  await kitchen.call('GET', '/staff/products', undefined, 403)
  await kitchen.call('PATCH', '/staff/store', { paused: false }, 403, match)
  const store = (await owner.call('GET', '/staff/store', undefined, 200)).value
  assert.equal(store.paused, true)
  await issue(undefined, delivery, 401)
  await a.begin()
  await b.begin()
  assert.equal((await issue(undefined, delivery, 409)).code, 'STORE_CLOSED')
  await a.call('GET', '/slots?mode=PICKUP&zone=canggu', undefined, 400)
  await a.call('GET', '/slots?mode=DELIVERY&zone=asing', undefined, 422)
  await owner.call('PATCH', '/staff/store', { paused: false }, 428)
  await owner.call('PATCH', '/staff/store', { paused: false }, 200, match)
  assert.deepEqual((await a.call('GET', '/slots?mode=PICKUP', undefined, 200)).value.items, [])
  assert.equal((await issue(undefined, delivery, 409)).code, 'OUT_OF_STOCK')
  const plan = {
    day: store.day,
    hours: store.hours.map((h) => ({ ...h, capacity: 3 })),
    limits: store.limits.map((l) => ({ ...l, capacity: 4 })),
  }
  await owner.call('PATCH', '/staff/store', { plan: { ...plan, day: '2026-12-15' } }, 409, {
    'If-Match': '"2"',
  })
  await owner.call('PATCH', '/staff/store', { plan }, 200, { 'If-Match': '"2"' })
  const slots = (await a.call('GET', '/slots?mode=DELIVERY&zone=canggu', undefined, 200)).value.items
  assert.equal(slots[0].startsAt, '2026-12-16T10:00:00.000Z')
  await issue([{ ...regular, price: 1 }], delivery, 400)
  await issue(undefined, { ...delivery, zone: 'asing' }, 422)
  assert.equal(
    (await issue(undefined, { ...delivery, slotId: '2026-12-16T08:00:00.000Z' }, 409)).code,
    'SLOT_FULL',
  )
  assert.equal((await issue([{ ...regular, qty: 4 }], delivery, 409)).code, 'SLOT_FULL')
  const quote = await issue()
  assert.equal(quote.total, 100000)
  assert.equal(quote.expiresAt, '2026-12-16T09:06:00.000Z')
  assert.equal(quote.fulfillment.slotId, slots[0].id)
  assert.deepEqual(await check(quote), quote)
  await check(quote, 404, b)
  for (const [slug, expected] of Object.entries({
    margherita: 85000,
    matah: 105000,
    pedas: 110000,
    bianca: 90000,
  })) {
    assert.equal((await issue([{ ...regular, slug }], pickup)).total, expected)
  }
  for (const [item, price] of [
    [recipe, 107000],
    [{ ...regular, sizeCm: 33, extras: ['keju'] }, 125000],
  ]) {
    assert.equal((await issue([item], pickup)).total, price)
    assert.equal((await issue([item])).total, price + 15000)
  }
  assert.equal((await db.dailyLimit.findFirstOrThrow()).capacity, 4)
  await menuTests(base, db, owner, kitchen, a)
  await assert.rejects(db.dailyLimit.updateMany({ data: { capacity: -1 } }), /daily_capacity/)
  const path = '/staff/products/margherita'
  const price = { variants: [{ sizeCm: 28, price: 90000 }] }
  await owner.call('PATCH', path, price, 403, { ...match, 'x-csrf-token': '' })
  await owner.call(
    'PATCH',
    path,
    { options: [{ code: 'unknown', kind: 'extra', price: 0, available: true }] },
    422,
    match,
  )
  const updates = await Promise.all([1, 2].map(() => owner.call('PATCH', path, price, null, match)))
  assert.deepEqual(updates.map((r) => r.status).sort(), [200, 412])
  assert.equal((await check(quote, 409)).code, 'PRICE_CHANGED')
  const updated = await issue()
  assert.equal(updated.total, 105000)
  await owner.call('PATCH', path, { active: false }, 200, { 'If-Match': '"2"' })
  assert.equal((await check(updated, 409)).code, 'OUT_OF_STOCK')
  const other = await issue([recipe])
  await owner.call(
    'PUT',
    '/staff/zones/canggu',
    { fee: 15000, minMinutes: 20, maxMinutes: 30, active: false },
    200,
    match,
  )
  assert.equal((await check(other, 422)).code, 'INVALID_ZONE')
  const expire = await issue([recipe], pickup)
  clock.set('17:06')
  assert.equal((await check(expire, 409)).code, 'QUOTE_EXPIRED')
  clock.set('17:29')
  const early = await issue([recipe], pickup)
  assert.equal(early.fulfillment.startsAt, '2026-12-16T09:00:00.000Z')
  clock.set('17:30')
  assert.equal((await check(early, 409)).code, 'SLOT_FULL')
  const last = await issue([recipe], pickup)
  assert.equal(last.fulfillment.startsAt, '2026-12-16T10:00:00.000Z')
  await owner.call('PATCH', '/staff/store', { paused: true }, 200, { 'If-Match': '"3"' })
  assert.equal((await check(last, 409)).code, 'STORE_CLOSED')
  assert.equal(await db.auditLog.count({ where: { action: 'PRODUCT_CHANGED' } }), 3)
}
