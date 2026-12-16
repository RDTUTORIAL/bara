import test from 'node:test'
import assert from 'node:assert/strict'
import { quoteInput } from '../dist/access/catalog-contracts.js'
import { priceItems, schedule, businessDay } from '../dist/catalog/rules.js'

const at = (time) => new Date('2026-12-16T' + time + ':00+08:00')
const store = { paused: false, opensAtMinute: 960, closesAtMinute: 1380, prepMinutes: 10 }
const zone = { minMinutes: 20, maxMinutes: 30 }
const hours = [16, 17, 18, 19, 20, 21, 22].map((hour) => ({ startsAt: at(hour + ':00'), capacity: 3 }))
const regular = { slug: 'margherita', sizeCm: 28, extras: [], qty: 1 }
const recipe = {
  slug: 'racik',
  sizeCm: 28,
  recipe: { base: 'tomato', cheese: 'double', toppings: ['salami', 'basil'] },
  qty: 1,
}
const fulfillment = { mode: 'PICKUP', slotId: 'ASAP' }
const option = (kind, code, price) => ({ kind, code, price, available: true })
const products = [
  {
    slug: 'margherita',
    active: true,
    limit: 2,
    variants: [
      { sizeCm: 28, price: 85000 },
      { sizeCm: 33, price: 110000 },
    ],
    options: [option('extra', 'keju', 15000)],
  },
  {
    slug: 'racik',
    active: true,
    limit: 2,
    variants: [{ sizeCm: 28, price: 65000 }],
    options: [
      option('base', 'tomato', 0),
      option('cheese', 'double', 22000),
      option('topping', 'salami', 15000),
      option('topping', 'basil', 5000),
    ],
  },
]
test('strict quote input rejects prices, invalid quantities, duplicate or mixed options and pickup zones', () => {
  const valid = (items) => quoteInput.safeParse({ items, fulfillment }).success
  assert.ok(valid([regular, recipe]))
  for (const item of [
    { ...regular, price: 1 },
    ...[0, -1, 1.5, 100].map((qty) => ({ ...regular, qty })),
    { ...regular, extras: ['keju', 'keju'] },
    { ...recipe, extras: [] },
    { ...recipe, sizeCm: 33 },
    ...[
      ['a', 'a'],
      ['a', 'b', 'c', 'd', 'e'],
    ].map((toppings) => ({ ...recipe, recipe: { ...recipe.recipe, toppings } })),
  ])
    assert.equal(valid([item]), false)
  assert.equal(
    quoteInput.safeParse({ items: [regular], fulfillment: { ...fulfillment, zone: 'canggu' } }).success,
    false,
  )
})
test('server-priced variants, options, normalized recipes and daily totals across sizes', () => {
  const lines = priceItems(products, [
    regular,
    { ...regular, sizeCm: 33, extras: ['keju'] },
    recipe,
    { ...recipe, recipe: { ...recipe.recipe, toppings: ['basil', 'salami'] } },
  ])
  assert.deepEqual(
    lines.map((l) => l.lineTotal),
    [85000, 125000, 214000],
  )
  assert.deepEqual(lines[2].recipe.toppings, ['basil', 'salami'])
  for (const items of [
    [{ ...regular, extras: ['unknown'] }],
    [
      { ...regular, qty: 2 },
      { ...regular, sizeCm: 33 },
    ],
    [{ ...regular, slug: 'unknown' }],
  ])
    assert.throws(() => priceItems(products, items))
  assert.throws(() => priceItems([{ ...products[0], limit: 0 }], [regular]))
  assert.throws(() =>
    priceItems(
      [{ ...products[0], options: [{ ...products[0].options[0], available: false }] }],
      [{ ...regular, extras: ['keju'] }],
    ),
  )
})
test('WITA service hours and closed or unconfigured kitchen', () => {
  assert.equal(businessDay(at('00:01')), '2026-12-16')
  for (const time of ['15:59', '22:31', '23:00']) assert.deepEqual(schedule(at(time), store, hours, 1), [])
  assert.equal(schedule(at('16:00'), store, hours, 1)[0].startsAt, at('16:00').toISOString())
  assert.deepEqual(schedule(at('17:01'), { ...store, paused: true }, hours, 1), [])
  assert.deepEqual(schedule(at('17:01'), store, [], 1), [])
  assert.deepEqual(schedule(at('17:01'), store, hours, 4), [])
})
test('arrival window remains 18–19 when kitchen moves from 17:30 to 18:00', () => {
  for (const [available, prep] of [
    [hours, '17:30'],
    [hours.slice(2), '18:00'],
  ]) {
    const first = schedule(at('17:01'), store, available, 3, zone)[0]
    assert.equal(first.startsAt, at('18:00').toISOString())
    assert.equal(first.endsAt, at('19:00').toISOString())
    assert.equal(first.prepStartAt, at(prep).toISOString())
  }
})

test('delivery at exactly 18:00 belongs to the next arrival window', () => {
  assert.equal(schedule(at('17:00'), store, hours, 1, zone)[0].startsAt, at('18:00').toISOString())
})
