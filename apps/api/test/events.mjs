import assert from 'node:assert/strict'
import { client, shop, staff } from './access.mjs'

async function stream(t, base, path, session, origin, expected = 200) {
  const controller = new AbortController()
  t.after(() => controller.abort())
  const response = await fetch(base + '/api/v1' + path, {
    headers: { cookie: session.state.cookie, origin, accept: 'text/event-stream' },
    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
  })
  assert.equal(response.status, expected, path)
  if (expected !== 200) {
    await response.body.cancel()
    return
  }
  assert.match(response.headers.get('content-type'), /^text\/event-stream/)
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  return async () => {
    for (;;) {
      while (!buffer.includes('\n\n')) {
        const { done, value } = await reader.read()
        if (done) return null
        buffer += value
      }
      const frame = buffer.slice(0, buffer.indexOf('\n\n'))
      buffer = buffer.slice(frame.length + 2)
      if (frame.startsWith(':') || frame.startsWith('event: heartbeat')) continue
      assert.match(frame, /^event: order\.updated\ndata: \{[^\n]+\}$/)
      return JSON.parse(frame.split('data: ')[1])
    }
  }
}

export async function streamTests(t, { base, db, buyer, cashier, cook, make, move, start }) {
  await t.test(
    'order streams recheck grants, send committed versions only, separate kitchen and cashier',
    async (t) => {
      start()
      const o = await make(false, false)
      const other = client(base)
      await other.begin()
      const path = '/orders/' + o.id + '/events'
      await stream(t, base, path, other, shop, 404)
      await stream(t, base, path, buyer, staff, 403)
      await stream(t, base, '/staff/events', buyer, staff, 401)
      const watch = await stream(t, base, path, buyer, shop)
      const cash = await stream(t, base, '/staff/events', cashier, staff)
      const kitchen = await stream(t, base, '/staff/events', cook, staff)
      const { transition } = await import('../dist/payments/state.js')
      await assert.rejects(
        db.$transaction(async (tx) => {
          await transition(tx, o.id, new Date(o.createdAt), 'CHANGE_PLANS', 'CANCELLED', 'CANCELLED')
          throw new Error('roll back')
        }),
        /roll back/,
      )
      const paid = await make()
      assert.deepEqual(await cash(), { number: paid.number, version: paid.version })
      const accepted = await move(cashier, paid, 'ACCEPT')
      const hint = { number: paid.number, version: accepted.version }
      assert.deepEqual(await kitchen(), hint)
      assert.deepEqual(await cash(), hint)
      const guestPath = '/orders/' + o.id
      const token = (await buyer.call('POST', guestPath + '/access-links', undefined, 201)).value.token
      await other.call('POST', '/guest-access', { token }, 200)
      const reader = await stream(t, base, path, other, shop)
      await db.guestAccess.deleteMany({ where: { orderId: o.id, readOnly: true } })
      await buyer.call('POST', guestPath + '/cancellations', { reason: 'CHANGE_PLANS' }, 200, {
        'idempotency-key': crypto.randomUUID(),
      })
      assert.deepEqual(await watch(), { number: o.number, version: 2 })
      assert.equal(await reader(), null)
      assert.deepEqual(await cash(), { number: o.number, version: 2 })
      await cashier.call('DELETE', '/staff/sessions/current', undefined, 204)
      await move(cook, accepted, 'PREPARE')
      assert.equal(await cash(), null)
      assert.equal((await kitchen()).version, accepted.version + 1)
      // Interrupt just the listener on this disposable test database.
      const killed = await db.$queryRaw`SELECT pg_terminate_backend(pid) AS done FROM pg_stat_activity
        WHERE datname=current_database() AND usename=current_user AND query='LISTEN bara_orders' AND state='idle'`
      assert.deepEqual(killed, [{ done: true }])
      assert.equal(await watch(), null)
      assert.equal(await kitchen(), null)
      await stream(t, base, path, buyer, shop)
      await stream(t, base, '/staff/events', cashier, staff, 401)
    },
  )
}
