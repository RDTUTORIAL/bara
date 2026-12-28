import { streamTests } from './events.mjs'
import assert from 'node:assert/strict'
import { client } from './access.mjs'
import { item, key, payload, quote } from './orders.mjs'

export async function operationsTests(
  t,
  { base, db, clock, now, owner, cook, cashier, record, set, notify, tick, held },
) {
  let buyer = client(base)
  await buyer.begin()
  const orders = '/staff/orders',
    tickets = '/staff/tickets'
  const get = async (c, path, status = 200) => (await c.call('GET', path, undefined, status)).value
  async function make(delivery = false, paid = true) {
    const fulfillment = delivery ? { mode: 'DELIVERY', zone: 'canggu', slotId: 'ASAP' } : undefined
    const q = await quote(buyer, [item], fulfillment)
    const body = { ...payload(q.id, delivery ? 'Jalan Raya Canggu 18' : undefined), note: 'WA 081234567890' }
    const o = (await buyer.call('POST', '/orders', body, 201, key())).value
    if (!paid) return o
    await buyer.call('POST', '/orders/' + o.id + '/payment-session', undefined, 200, key())
    const settlement_time = new Date(now().getTime() + 7 * 3600000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ')
    const r = set(record(o, { settlement_time }))
    await notify(r)
    await tick()
    const receipt = await get(buyer, '/orders/' + o.id)
    assert.equal(receipt.paymentStatus, 'PAID')
    return { ...receipt, r }
  }
  const action = (c, o, body, status = 200, k = key()) =>
    c.call(
      'POST',
      orders + '/' + o.id + '/transitions',
      typeof body === 'string' ? { action: body } : body,
      status,
      { 'if-match': '"' + o.version + '"', ...k },
    )
  const move = async (c, o, body) => ({ ...o, ...(await action(c, o, body)).value })
  const packed = async (o) => {
    for (const step of ['PREPARE', 'BAKE', 'PACK']) o = await move(cook, o, step)
    return o
  }
  const start = () => clock.set('17:03')
  await t.test('staff permissions, unpaid orders, invalid transitions and queue filters', async () => {
    start()
    const o = await make(false, false)
    await get(cook, orders, 403)
    await get(cook, orders + '/' + o.id, 403)
    await get(cashier, tickets, 403)
    await get(buyer, tickets, 401)
    await get(cashier, orders + '?date=2026-02-30', 400)
    await get(cashier, orders + '?other=true', 400)
    await action(cashier, o, 'ACCEPT', 409)
    await action(cook, o, 'ACCEPT', 403)
    await action(cashier, o, 'PREPARE', 403)
    await action(cashier, o, 'CANCEL', 400)
    // Staff see an unpaid order as soon as it exists, but cannot start it.
    const [unpaid] = (await get(cashier, orders + '?number=' + o.number)).items
    assert.equal(unpaid.paymentStatus, 'PENDING')
    assert.deepEqual(unpaid.actions, [])
    assert.ok(unpaid.items[0].slug && unpaid.items[0].qty)
    assert.equal(await held(o), 'HELD')
  })
  await t.test(
    'two concurrent accepts create exactly one private kitchen ticket, pickup only completes after handover',
    async () => {
      start()
      const o = await make()
      clock.set('17:06')
      const query = orders + '?date=2026-12-16&mode=PICKUP&status=AWAITING_ACCEPTANCE&number=' + o.number
      const list = await get(cashier, query)
      assert.equal(list.items.length, 1)
      assert.equal(list.items[0].attention, 'REMINDER')
      assert.ok(!JSON.stringify(list).includes('081234'))
      clock.set('17:08')
      const detail = await owner.call('GET', orders + '/' + o.id, undefined, 200)
      assert.equal(detail.headers.get('etag'), '"2"')
      assert.equal(detail.value.attention, 'ESCALATED')
      assert.ok(detail.value.contact.phone)
      const accept = { action: 'ACCEPT', kitchenNote: 'Potong delapan' }
      await cashier.call('POST', orders + '/' + o.id + '/transitions', accept, 428, key())
      await action(cashier, o, accept, 400, {})
      await action(cashier, o, { action: 'ACCEPT', kitchenNote: 'WA 081234567890' }, 400)
      await action(cashier, o, 'REJECT', 400)
      const k = key(),
        clients = [cashier, owner]
      const results = await Promise.all(clients.map((c) => action(c, o, accept, null, k)))
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 412])
      const n = results.findIndex((r) => r.status === 200)
      const accepted = results[n].value
      assert.ok(accepted.ticketId)
      assert.equal((await action(clients[n], o, accept, 200, k)).value.ticketId, accepted.ticketId)
      await action(clients[n], o, { action: 'REJECT', reason: 'SOLD_OUT' }, 409, k)
      assert.equal(await db.kitchenTicket.count({ where: { orderId: o.id } }), 1)
      const kitchen = (await get(cook, tickets)).items.find((x) => x.id === o.id)
      assert.equal(kitchen.kitchenNote, 'Potong delapan')
      assert.match(kitchen.items[0].name, /Matah/)
      assert.doesNotMatch(
        JSON.stringify(kitchen),
        /total|payment|price|contact|phone|address|081234|Made Uji|amount|courier/i,
      )
      await action(cook, accepted, 'BAKE', 409)
      const box = await packed(accepted)
      await action(cashier, box, { action: 'DISPATCH', courier: 'Wayan' }, 409)
      await action(cashier, box, 'COMPLETE', 409)
      const ready = await move(cashier, box, 'READY_FOR_PICKUP')
      assert.equal((await get(buyer, '/orders/' + o.id)).fulfillmentStatus, 'READY_FOR_PICKUP')
      const done = await move(cashier, ready, 'COMPLETE')
      assert.equal(done.fulfillmentStatus, 'COMPLETED')
      assert.equal(await held(o), 'CONSUMED')
      assert.equal(
        (await get(cook, tickets)).items.some((x) => x.id === o.id),
        false,
      )
      assert.equal((await get(buyer, '/orders/' + o.id)).history.length, done.version)
      await action(owner, done, { action: 'CANCEL', reason: 'SOLD_OUT' }, 409)
    },
  )
  await t.test(
    'delivery requires courier, late acceptance reschedules inside the promise or rejects',
    async () => {
      start()
      const o = await make(true)
      clock.set('18:01')
      const accepted = await move(cashier, o, 'ACCEPT')
      assert.equal((await get(cashier, orders + '/' + o.id)).prepStartAt, now().toISOString())
      const box = await packed(accepted)
      await action(cashier, box, 'DISPATCH', 400)
      await action(cashier, box, 'READY_FOR_PICKUP', 409)
      const dispatched = await move(cashier, box, { action: 'DISPATCH', courier: 'Kadek' })
      assert.equal((await get(cashier, orders + '/' + o.id)).courier, 'Kadek')
      await move(cashier, dispatched, 'COMPLETE')
      assert.doesNotMatch(JSON.stringify(await get(buyer, '/orders/' + o.id)), /Kadek/)
      start()
      const stale = await make()
      clock.set('17:59')
      await action(cashier, stale, 'ACCEPT', 409)
      const rejected = await move(cashier, stale, { action: 'REJECT', reason: 'SLOT_UNAVAILABLE' })
      assert.equal(rejected.fulfillmentStatus, 'CANCELLED')
      assert.equal(await held(stale), 'RELEASED')
      assert.equal((await get(buyer, '/orders/' + stale.id)).paymentStatus, 'REFUND_PENDING')
      assert.equal(await db.refund.count({ where: { attemptId: stale.r.transaction_id } }), 1)
    },
  )
  await t.test(
    'only supervisors may cancel accepted work, preserve used quota and close the ticket',
    async () => {
      start()
      for (const begun of [false, true]) {
        const o = await make()
        let current = await move(cashier, o, 'ACCEPT')
        if (begun) current = await move(cook, current, 'PREPARE')
        const cancel = { action: 'CANCEL', reason: 'SOLD_OUT' }
        await action(cashier, current, cancel, 403)
        await move(owner, current, cancel)
        assert.equal(await held(o), begun ? 'CONSUMED' : 'RELEASED')
        assert.equal(
          (await get(cook, tickets)).items.some((x) => x.id === o.id),
          false,
        )
        assert.equal(await db.refund.count({ where: { attemptId: o.r.transaction_id } }), 1)
      }
    },
  )
  const daily = '/staff/reports/daily?date=2026-12-16'
  const dispute = async (o, status = 'chargeback') => {
    await notify(set({ ...o.r, transaction_status: status }))
    await tick()
    return (await get(owner, '/staff/payments/cases')).items.find(
      (c) => c.transactionId === o.r.transaction_id && c.kind === 'REVERSAL',
    )
  }
  const decide = (issue, decision, status = 200, handover, headers = key()) =>
    owner.call(
      'POST',
      '/staff/payments/cases/' + issue.id + '/resolutions',
      { decision, evidence: 'CHECK-9857', handover },
      status,
      headers,
    )
  await t.test(
    'a dispute freezes kitchen work, owner can restore the verified stage, reversal consumes used quota',
    async () => {
      start()
      const o = await make()
      const active = await move(cook, await move(cashier, o, 'ACCEPT'), 'PREPARE')
      const issue = await dispute(o, 'partial_chargeback')
      const ticket = (await get(cook, tickets)).items.find((x) => x.id === o.id)
      assert.equal(ticket.onHold, true)
      assert.deepEqual(ticket.actions, [])
      await action(cook, ticket, 'BAKE', 409)
      await decide(issue, 'RESTORE', 409)
      set(o.r)
      clock.set('17:04')
      await tick()
      await decide(issue, 'RESTORE')
      const restored = await get(cashier, orders + '/' + o.id)
      assert.equal(restored.fulfillmentStatus, active.fulfillmentStatus)
      await move(cook, restored, 'BAKE')
      const reversed = await dispute(o)
      await decide(reversed, 'REVERSED')
      assert.equal((await get(buyer, '/orders/' + o.id)).fulfillmentStatus, 'CANCELLED')
      assert.equal(await held(o), 'CONSUMED')
      assert.equal(await db.refund.count({ where: { attemptId: o.r.transaction_id } }), 0)
      assert.ok((await db.kitchenTicket.findUnique({ where: { orderId: o.id } })).closedAt)
    },
  )
  await t.test('handover confirmation is mandatory when a disputed delivery has left the shop', async () => {
    start()
    const o = await make(true)
    const box = await packed(await move(cashier, o, 'ACCEPT'))
    await move(cashier, box, { action: 'DISPATCH', courier: 'Made' })
    const issue = await dispute(o)
    await decide(issue, 'REVERSED', 409)
    await decide(issue, 'REVERSED', 200, 'DELIVERED')
    assert.equal((await get(buyer, '/orders/' + o.id)).fulfillmentStatus, 'COMPLETED')
    assert.equal(await held(o), 'CONSUMED')
  })
  await t.test(
    'daily report excludes unpaid amounts, respects WITA, and retains completed orders after a dispute',
    async () => {
      start()
      await get(cook, daily, 403)
      await get(cashier, daily, 403)
      await get(owner, '/staff/reports/daily?date=2026-02-30', 400)
      await get(owner, '/staff/reports/daily', 400)
      const before = await get(owner, daily)
      assert.ok(before.refunded > 0)
      await make(false, false)
      const unpaid = await get(owner, daily)
      assert.equal(unpaid.orders, before.orders + 1)
      assert.equal(unpaid.gross, before.gross)
      const o = await make()
      const box = await packed(await move(cashier, o, 'ACCEPT'))
      await move(cashier, await move(cashier, box, 'READY_FOR_PICKUP'), 'COMPLETE')
      const after = await get(owner, daily)
      assert.equal(after.completed, before.completed + 1)
      assert.equal(after.gross, before.gross + o.total)
      assert.equal(after.qris, before.qris + o.total)
      const issue = await dispute(o)
      assert.equal((await get(owner, daily)).openCases, after.openCases + 1)
      await decide(issue, 'REVERSED')
      assert.equal((await get(buyer, '/orders/' + o.id)).fulfillmentStatus, 'COMPLETED')
      assert.equal((await get(owner, daily)).completed, after.completed)
      assert.equal((await get(owner, daily)).openCases, after.openCases)
      assert.equal((await get(owner, '/staff/reports/daily?date=2026-12-17')).orders, 0)
      await db.order.update({ where: { id: o.id }, data: { createdAt: new Date('2026-12-16T16:00:00Z') } })
      assert.equal((await get(owner, '/staff/reports/daily?date=2026-12-17')).orders, 1)
    },
  )
  buyer = client(base)
  await buyer.begin()
  await t.test('external full refund counts once on the confirmation day without dispatch', async () => {
    start()
    const o = await make()
    await move(cashier, o, 'ACCEPT')
    const before = await get(owner, daily)
    await notify(set({ ...o.r, transaction_status: 'refund', refund_amount: o.total + '.00' }))
    await tick()
    const issue = (await get(owner, '/staff/payments/cases')).items.find(
      (c) => c.transactionId === o.r.transaction_id,
    )
    const headers = key()
    await decide(issue, 'REVERSED', 200, undefined, headers)
    await decide(issue, 'REVERSED', 200, undefined, headers)
    assert.equal((await get(buyer, '/orders/' + o.id)).paymentStatus, 'REFUNDED')
    const report = await get(owner, daily)
    assert.equal(report.refunded, before.refunded + o.total)
    assert.equal(report.gross, before.gross)
    const refund = await db.refund.findUniqueOrThrow({ where: { attemptId: o.r.transaction_id } })
    assert.equal(refund.state, 'CONFIRMED')
    assert.equal(refund.sentAt, null)
    assert.equal(refund.evidence, 'CHECK-9857')
  })
  await t.test('two primary incidents allow closing one while retaining the kitchen hold', async () => {
    start()
    const o = await make()
    await move(cook, await move(cashier, o, 'ACCEPT'), 'PREPARE')
    const first = await dispute(o, 'partial_chargeback')
    set({ ...o.r, fraud_status: 'challenge' })
    clock.set('17:04')
    await tick()
    const other = (await get(owner, '/staff/payments/cases')).items.find(
      (c) => c.transactionId === o.r.transaction_id && c.kind === 'SUSPICIOUS',
    )
    assert.ok(other)
    set(o.r)
    clock.set('17:05')
    await tick()
    await decide(first, 'RESTORE', 409)
    await decide(other, 'CHECKED')
    const heldTicket = (await get(cook, tickets)).items.find((t) => t.id === o.id)
    assert.equal(heldTicket.onHold, true)
    await action(cook, heldTicket, 'BAKE', 409)
    await decide(first, 'CHECKED', 409)
    await decide(first, 'RESTORE')
    const restored = await get(owner, orders + '/' + o.id)
    assert.equal(restored.fulfillmentStatus, 'PREPARING')
    await move(cook, restored, 'BAKE')
  })
  await streamTests(t, { base, db, buyer, cashier, cook, make, move, start })
}
