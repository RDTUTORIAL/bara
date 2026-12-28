import {paymentTests} from './payments.mjs'
import { orderTests } from './orders.mjs'
import { quoteTests } from './quotes.mjs'
import assert from 'node:assert/strict'
import { client, stranger, password } from './access.mjs'

export async function staffTests(t, base, db, config, clock) {
  const owner = client(base, true)
  const a = client(base, true)
  const b = client(base, true)
  const email = 'owner@example.org'
  const employee = 'kitchen@example.org'
  const users = '/staff/users'
  const login = '/staff/sessions'
  const hire = { name: 'Made', email: employee, password, role: 'KITCHEN' }
  await t.test('staff accounts, role boundaries and revocation', async t => {
    const anon = await owner.begin()
    assert.equal(anon.value.actor.role, 'ANONYMOUS')
    assert.match(owner.state.cookie, /^__Host-bara-staff=/)
    await owner.call('GET', users, undefined, 401)
    await owner.call('GET', '/staff/session', undefined, 403, { origin: stranger })
    const { saveOwner } = await import('../dist/access/staff.js')
    await assert.rejects(saveOwner(db, 'test@example.org', password), 'a customer account cannot become the owner')
    await saveOwner(db, email, 'an earlier password')
    await saveOwner(db, email, password)
    await owner.call('POST', login, { email, password: 'an earlier password' }, 401)
    const { value } = await owner.call('POST', login, { email, password }, 200)
    assert.equal(value.actor.role, 'OWNER')
    const self = users + '/' + value.actor.id
    const change = { active: false }
    const version = { 'if-match': '"1"' }
    await owner.call('PATCH', self, change, 428)
    await owner.call('PATCH', self, change, 412, version)
    await owner.call('PATCH', self, change, 409, { 'if-match': '"2"' })
    await owner.call('PATCH', self, { role: 'ADMIN' }, 409, { 'if-match': '"2"' })
    await owner.call('DELETE', self, undefined, 409)
    // The owner keeps this screen after choosing a new password. Other screens sign in again.
    const spare = client(base, true)
    await spare.begin()
    await spare.call('POST', login, { email, password }, 200)
    await owner.call('PATCH', self, { name: 'Kadek', password }, 200, { 'if-match': '"2"' })
    await owner.call('GET', users, undefined, 200)
    await spare.call('GET', users, undefined, 401)
    await owner.call('POST', users, { ...hire, role: 'CUSTOMER' }, 400)
    await owner.call('POST', users, { ...hire, password: 'pendek' }, 400)
    await owner.call('POST', users, hire, 201)
    await owner.call('POST', users, hire, 409)
    await owner.call('POST', users, { ...hire, email: 'test@example.org' }, 409)
    await a.begin()
    await b.begin()
    const active = await a.call('POST', login, { email: employee, password }, 200)
    assert.equal(active.value.actor.role, 'KITCHEN')
    await a.call('GET', users, undefined, 403)
    // One address serves both sides, so the separate cookies must keep the sessions apart.
    await a.call('GET', '/me', undefined, 401)
    await a.call('POST', users, { ...hire, email: 'friend@example.org' }, 403)
    await a.call('DELETE', self, undefined, 403)
    await b.call('POST', login, { email: employee, password: 'wrong password' }, 401)
    const signedIn = await b.call('POST', login, { email: employee, password }, 200)
    assert.equal(signedIn.value.actor.role, 'KITCHEN')
    assert.ok(Math.abs(Date.parse(signedIn.value.expiresAt) - Date.now() - 8 * 3600000) < 5000)
    const guest = client(base)
    await guest.begin()
    await guest.call('GET', '/staff/orders', undefined, 401)
    await guest.call('GET', users, undefined, 401)
    await guest.call('GET', '/me', undefined, 401, { cookie: b.state.cookie.replace('staff', 'shop') })
    await guest.call('POST', '/sessions', { email: employee, password }, 401)
    await t.test('catalog, versioned staff edits, quotes, expiry and session isolation', () =>
      quoteTests(base, db, owner, a, clock))
    await orderTests(t, base, db, owner, clock)
    const cashier = client(base, true)
    await cashier.begin()
    const counter = 'counter@example.org'
    await owner.call('POST', users, { ...hire, email: counter, role: 'CASHIER' }, 201)
    await cashier.call('POST', login, { email: counter, password }, 200)
    await paymentTests(t,db,config,clock,clock.now,owner,b,cashier)
    const target = users + '/' + active.value.actor.id
    const role = { role: 'CASHIER' }
    const updates = await Promise.all([1, 2].map(() => owner.call('PATCH', target, role, null, version)))
    assert.deepEqual(updates.map(r => r.status).sort(), [200, 412])
    for (const c of [a,b]) assert.equal((await c.begin()).value.actor.role, 'ANONYMOUS')
    const list = (await owner.call('GET', users, undefined, 200)).value.items
    assert.equal(list.length, 3)
    assert.equal(list.find(s => s.email === counter).role, 'CASHIER')
    const id = active.value.actor.id
    assert.equal(list.find(s => s.id === id).role, 'CASHIER')
    assert.ok(!JSON.stringify(list).includes('password'))
    await owner.call('PATCH', target, change, 200, { 'if-match': '"2"' })
    await b.call('POST', login, { email: employee, password }, 401)
    // Removal frees the email but keeps the row that the audit trail points at.
    await owner.call('DELETE', target, undefined, 204)
    await owner.call('DELETE', target, undefined, 404)
    await owner.call('PATCH', target, { active: true }, 404, { 'if-match': '"4"' })
    assert.equal((await owner.call('GET', users, undefined, 200)).value.items.length, 2)
    const removed = await db.user.findUniqueOrThrow({ where: { id } })
    assert.deepEqual([removed.name, removed.passwordHash, removed.active], ['', null, false])
    await owner.call('POST', users, hire, 201)
    await owner.call('DELETE', '/staff/sessions/current', undefined, 204)
    await owner.call('GET', users, undefined, 401)
    const audit = await db.auditLog.findMany()
    assert.ok(audit.some(x => x.targetId === id && x.actorId === value.actor.id && x.action.startsWith('STAFF_CHANGE:KITCHEN>CASHIER')))
    for (const secret of [password, email, employee]) assert.ok(!JSON.stringify(audit).includes(secret))
    await assert.rejects(db.auditLog.deleteMany(), /audit_append_only/)
  })
}
