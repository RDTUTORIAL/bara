import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as order from '../src/order.ts'

test('the oven clock uses Bali time, including the overnight interval', () => {
  for (const [utc, remaining] of [
    ['07:59:59', 1],
    ['08:00:00', 0],
    ['14:59:59', 0],
    ['15:00:00', 61200],
    ['16:00:00', 57600],
  ]) {
    assert.equal(order.untilOpening(Date.parse('2026-07-02T' + utc + 'Z')), remaining)
  }
})
const recipe = { base: 'tomato', cheese: 'double', toppings: ['basil', 'salami'] }
test('custom pizza price and identity use normalized ingredient IDs', () => {
  const a = order.custom(recipe),
    b = order.custom({ ...recipe, toppings: ['salami', 'basil'] })
  assert.equal(order.unit(a), 107000)
  assert.equal(order.add([a], b)[0].qty, 2)
  assert.equal(order.add([a], order.custom({ ...recipe, cheese: 'none' })).length, 2)
  assert.equal(order.add([a], order.custom({ ...recipe, base: 'oil' })).length, 2)
  assert.match(order.lineDetails(a), /Salami/)
  assert.equal(order.restore(JSON.stringify([{ ...a, price: 5 }])).map(order.unit)[0], 107000)
})
test('reject unknown, mixed, duplicate and over-limit recipes from untrusted storage', () => {
  const a = order.custom(recipe)
  const invalid = [
    null,
    {},
    { ...recipe, base: '__proto__' },
    { ...recipe, cheese: false },
    ...['basil', ['fake'], ['basil', 'basil'], ['basil', 'salami', 'mushroom', 'chili', 'chicken']].map(
      (toppings) => ({ ...recipe, toppings }),
    ),
  ]
  assert.deepEqual(
    order.restore(
      JSON.stringify([
        ...invalid.map((recipe) => ({ ...a, recipe })),
        { ...a, large: true },
        { ...a, extras: ['keju'] },
        { ...a, slug: 'matah' },
      ]),
    ),
    [],
  )
})
test('area determines prices, pickup is free and prefilled message excludes personal data', () => {
  const items = [order.line('matah'), order.custom(recipe)]
  assert.deepEqual(order.zones.map(z => z.code), [
    'canggu', 'berawa', 'pererenan', 'seminyak', 'kerobokan', 'munggu',
  ])
  for (const z of order.zones) {
    assert.equal(order.totals(items, true, z.name).total, 212000 + z.fee)
    assert.equal(order.totals(items, false, z.name).fee, 0)
  }
  const link = new URL(
    order.whatsapp({
      id: 'BR-123',
      items,
      delivery: true,
      zone: 'Seminyak',
      time: 'Segera',
      payment: 'QRIS',
      name: 'do not send',
      address: 'secret',
    }),
  )
  assert.equal(link.host, 'wa.me')
  const text = link.searchParams.get('text')
  assert.match(text, /Seminyak/)
  assert.match(text, /Salami/)
  assert.match(text, /237.000/)
  assert.doesNotMatch(text, /do not send|secret/)
})
