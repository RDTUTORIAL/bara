import {paymentTests} from './payments.mjs'
import { orderTests } from './orders.mjs'
import { quoteTests } from './quotes.mjs'
import assert from 'node:assert/strict'
import { TOTP } from 'otpauth'
import { client, letter, stranger, password } from './access.mjs'

export const code = (secret, step = 0) => new TOTP({ secret }).generate({ timestamp: Date.now() + step * 30000 })

export async function seed(db, config, email) {
  const { factorSecret } = await import('../dist/access/credentials.js')
  const { secondFactor } = await db.user.findUniqueOrThrow({ where: { email } })
  return factorSecret(config.factorKey, email, secondFactor)
}

export async function staffTests(t, base, db, config, clock) {
  const owner = client(base, true)
  const a = client(base, true)
  const b = client(base, true)
  const email = 'owner@example.org'
  const employee = 'kitchen@example.org'
  const users = '/staff/users'
  const activate = '/staff/activations'
  const login = '/staff/sessions'
  const reauth = '/staff/reauthentications'
  const invite = { email: employee, role: 'KITCHEN' }
  await t.test('staff invite, replay prevention, role boundaries and revocation', async t => {
    const anon = await owner.begin()
    assert.equal(anon.value.actor.role, 'ANONYMOUS')
    assert.match(owner.state.cookie, /^__Host-bara-staff=/)
    await owner.call('GET', users, undefined, 401)
    await owner.call('GET', '/staff/session', undefined, 403, { origin: stranger })
    const { firstOwner } = await import('../dist/access/staff.js')
    await firstOwner(db, config, email)
    await assert.rejects(firstOwner(db, config, 'duplicate@example.org'))
    const letter1 = letter(config.mailDir, email, 'invite')
    assert.equal(letter1.secret, undefined, 'the factor must not travel with the invitation')
    const enroll = '/staff/enrollments'
    await owner.call('POST', enroll, { token: 'a'.repeat(43) }, 400)
    letter1.secret = (await owner.call('POST', enroll, { token: letter1.token }, 200)).value.secret
    assert.equal(letter1.secret, await seed(db, config, email))
    const payload = { password, token: letter1.token, code: code(letter1.secret, -1) }
    const { value } = await owner.call('POST', activate, payload, 200)
    assert.equal(value.actor.role, 'OWNER')
    await assert.rejects(firstOwner(db, config, email))
    await owner.call('POST', activate, payload, 400)
    await owner.call('POST', enroll, { token: letter1.token }, 400)
    const self = users + '/' + value.actor.id
    await owner.call('POST', users, invite, 403)
    await owner.call('POST', reauth, { password, code: payload.code }, 401)
    await owner.call('POST', reauth, { password, code: code(letter1.secret) }, 200)
    const change = { active: false, reason: 'SHIFT_END' }
    const version = { 'if-match': '"1"' }
    await owner.call('PATCH', self, change, 428)
    await owner.call('PATCH', self, change, 409, version)
    await owner.call('POST', users, invite, 201)
    const letter2 = letter(config.mailDir, employee, 'invite')
    letter2.secret = await seed(db, config, employee)
    await a.begin()
    await b.begin()
    const prev = code(letter2.secret, -1)
    const active = await a.call('POST', activate, { token: letter2.token, password, code: prev }, 200)
    assert.equal(active.value.actor.role, 'KITCHEN')
    await a.call('GET', users, undefined, 403)
    // One address serves both sides, so the separate cookies must keep the sessions apart.
    await a.call('GET', '/me', undefined, 401)
    await b.call('POST', login, { email: employee, password, code: prev }, 401)
    const otp = code(letter2.secret)
    const signedIn = await b.call('POST', login, { email: employee, password, code: otp }, 200)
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
    await owner.call('POST', users, { email: counter, role: 'CASHIER' }, 201)
    const letter3 = letter(config.mailDir, counter, 'invite')
    letter3.secret = await seed(db, config, counter)
    await cashier.call('POST', activate, { token: letter3.token, password, code: code(letter3.secret) }, 200)
    await paymentTests(t,db,config,clock,clock.now,owner,b,cashier)
    const target = users + '/' + active.value.actor.id
    const role = { role: 'CASHIER', reason: 'ROLE_CHANGE' }
    const updates = await Promise.all([1, 2].map(() => owner.call('PATCH', target, role, null, version)))
    assert.deepEqual(updates.map(r => r.status).sort(), [200, 412])
    for (const c of [a,b]) assert.equal((await c.begin()).value.actor.role, 'ANONYMOUS')
    const list = (await owner.call('GET', users, undefined, 200)).value.items
    assert.equal(list.length, 3)
    assert.equal(list.find(s => s.email === counter).role, 'CASHIER')
    const id = active.value.actor.id
    assert.equal(list.find(s => s.id === id).role, 'CASHIER')
    assert.ok(!JSON.stringify(list).includes('password'))
    assert.notEqual((await db.user.findUniqueOrThrow({ where: { id } })).secondFactor, letter2.secret)
    await owner.call('PATCH', target, change, 200, { 'if-match': '"2"' })
    await b.call('POST', login, { email: employee, password, code: code(letter2.secret, 1) }, 401)
    await db.session.updateMany({ data: { reauthenticatedAt: new Date(Date.now() - 301000) } })
    await owner.call('POST', users, invite, 403)
    await owner.call('DELETE', '/staff/sessions/current', undefined, 204)
    await owner.call('GET', users, undefined, 401)
    const audit = await db.auditLog.findMany()
    assert.ok(audit.some(x => x.targetId === id && x.actorId === value.actor.id && x.reason === 'ROLE_CHANGE'))
    for (const secret of [password, email, employee, letter2.secret, letter2.token]) assert.ok(!JSON.stringify(audit).includes(secret))
    await assert.rejects(db.auditLog.deleteMany(), /audit_append_only/)
  })
}
