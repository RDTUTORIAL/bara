import assert from 'node:assert/strict'
import { client, web, stranger } from './access.mjs'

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
      await stream(t, base, path, other, web, 404)
      await stream(t, base, path, buyer, stranger, 403)
      await stream(t, base, '/staff/events', buyer, web, 401)
      const watch = await stream(t, base, path, buyer, web)
      const cash = await stream(t, base, '/staff/events', cashier, web)
      const kitchen = await stream(t, base, '/staff/events', cook, web)
      const { transition } = await import('../dist/payments/state.js')
      await assert.rejects(
        db.$transaction(async (tx) => {
          await transition(tx, o.id, new Date(o.createdAt), 'CHANGE_PLANS', 'CANCELLED', 'CANCELLED')
          throw new Error('roll back')
        }),
        /roll back/,
      )
      const paid = await make()
      assert.deepEqual(await cash(), { number: paid.number, version: 1 }, 'a new unpaid order reaches the cashier')
      assert.deepEqual(await cash(), { number: paid.number, version: paid.version })
      const accepted = await move(cashier, paid, 'ACCEPT')
      const hint = { number: paid.number, version: accepted.version }
      assert.deepEqual(await kitchen(), hint)
      assert.deepEqual(await cash(), hint)
      const guestPath = '/orders/' + o.id
      const token = (await buyer.call('POST', guestPath + '/access-links', undefined, 201)).value.token
      await other.call('POST', '/guest-access', { token }, 200)
      const reader = await stream(t, base, path, other, web)
      await db.guestAccess.deleteMany({ where: { orderId: o.id, readOnly: true } })
      await buyer.call('POST', guestPath + '/cancellations', { reason: 'CHANGE_PLANS' }, 200, {
        'idempotency-key': crypto.randomUUID(),
      })
      assert.deepEqual(await watch(), { number: o.number, version: 2 })
      assert.equal(await reader(), null)
      assert.deepEqual(await cash(), { number: o.number, version: 2 })
      // Hold both staff reads in flight while the cashier loses access.
      await db.$transaction(async (tx) => {
        await tx.$executeRaw`LOCK TABLE orders IN ACCESS EXCLUSIVE MODE`
        await db.$queryRaw`SELECT pg_notify('bara_orders', ${paid.id})::text`
        const deadline = Date.now() + 1500
        for (;;) {
          const [locks] = await tx.$queryRaw`SELECT count(*)::int AS waiting FROM pg_locks
            WHERE relation='orders'::regclass AND mode='AccessShareLock' AND NOT granted`
          if (locks.waiting >= 2) break
          assert.ok(Date.now() < deadline, 'both staff streams must be blocked on their order read')
          await new Promise((resolve) => setTimeout(resolve, 10))
        }
        await cashier.call('DELETE', '/staff/sessions/current', undefined, 204)
      })
      assert.deepEqual(await kitchen(), hint)
      await move(cook, accepted, 'PREPARE')
      assert.equal(await cash(), null)
      assert.equal((await kitchen()).version, accepted.version + 1)
      // Interrupt just the listener on this disposable test database.
      const killed = await db.$queryRaw`SELECT pg_terminate_backend(pid) AS done FROM pg_stat_activity
        WHERE datname=current_database() AND usename=current_user AND application_name='bara-orders'`
      assert.deepEqual(killed, [{ done: true }])
      assert.equal(await watch(), null)
      assert.equal(await kitchen(), null)
      await stream(t, base, path, buyer, web)
      await stream(t, base, '/staff/events', cashier, web, 401)
    },
  )
}
