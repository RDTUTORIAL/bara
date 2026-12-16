import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pizzas, line, add, unit, restore, totals, rupiah, validate } from '../src/order.ts'

test('four menu prices in integer IDR, with no fractional digits', () => {
  assert.deepEqual(
    pizzas.map((p) => unit(line(p.slug))),
    [85000, 105000, 110000, 90000],
  )
  assert.equal(rupiah(110000).replace(/\s/g, ''), 'Rp110.000')
})

test('size and extras apply to each pizza and cart combines identical options only', () => {
  const a = line('matah', true, ['basil', 'keju'], 2)
  const b = line('matah', true, ['keju', 'basil'])
  assert.equal(unit(a), 150000)
  const cart = add(add([a], b), line('matah'))
  assert.deepEqual(
    cart.map((l) => l.qty),
    [3, 1],
  )
  assert.deepEqual(totals(cart, true), { subtotal: 555000, fee: 15000, total: 570000 })
  assert.equal(totals(cart, false).total, 555000)
  assert.equal(totals([], true).total, 0)
})

test('discard invalid cached input, recompute amounts and merge equivalent lines', () => {
  const good = line('bianca')
  assert.deepEqual(restore('bad json'), [])
  assert.deepEqual(restore('{}'), [])
  assert.deepEqual(
    restore(
      JSON.stringify([
        null,
        false,
        { ...good, slug: 'bad' },
        ...[0, 1.3, -1, '3', 1e30].map((qty) => ({ ...good, qty })),
        { ...good, extras: ['__proto__'] },
        { ...good, extras: ['keju', 'keju'] },
        { ...good, large: 'false' },
        { ...good, price: 1 },
        good,
      ]),
    ),
    [{ ...good, qty: 2 }],
  )
})

test('customer data and delivery requirements are validated at their own step', () => {
  const data = { name: '  ', phone: '1234', delivery: true, address: '', time: '', payment: '' }
  assert.deepEqual(Object.keys(validate(1, data)), ['name', 'phone'])
  assert.deepEqual(validate(1, { ...data, name: 'Ayu', phone: '+62 812-3456-7890' }), {})
  assert.ok(validate(1, { ...data, phone: '08x123456789' }).phone)
  assert.deepEqual(Object.keys(validate(2, data)), ['address', 'time'])
  assert.deepEqual(validate(2, { ...data, delivery: false, time: 'Segera' }), {})
  assert.ok(validate(3, data).payment)
  assert.deepEqual(validate(3, { ...data, payment: 'QRIS' }), {})
})

test('a receipt removes only confirmed quantities including matching recipes', async () => {
  const { custom, subtractOrdered } = await import('../src/order.ts')
  const recipe = custom({ base: 'tomato', cheese: 'normal', toppings: ['basil', 'salami'] })
  const other = line('matah', true)
  const cart = [line('matah', false, [], 3), other, recipe]
  const ordered = [line('matah'), recipe]
  assert.deepEqual(subtractOrdered(cart, ordered), [line('matah', false, [], 2), other])
  assert.equal(cart[0].qty, 3)
})
