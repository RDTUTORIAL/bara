import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'

export const web = 'http://127.0.0.1:5183'
export const stranger = 'http://127.0.0.1:5184'
export const password = 'panas dari oven hari ini'

export function client(base, staff = false, origin = web) {
  const state = { cookie: '', csrf: '' }
  async function call(method, path, body, expected, headers = {}) {
    const response = await fetch(base + '/api/v1' + path, {
      method, headers: {
        origin, cookie: state.cookie, 'x-csrf-token': state.csrf,
        ...(body !== undefined && { 'content-type': 'application/json' }), ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const value = response.status === 204 ? null : await response.json()
    if (expected !== null) assert.equal(response.status, expected, method + ' ' + path + ' returned ' + response.status + ' ' + (value?.code ?? ''))
    assert.equal(response.headers.get('cache-control'), 'no-store')
    if (response.status >= 400) {
      assert.ok(value.requestId && value.code && value.message)
      assert.doesNotMatch(JSON.stringify(value), /DATABASE_URL|postgresql:|passwordHash|node_modules/)
    }
    const cookie = response.headers.get('set-cookie')
    if (cookie) {
      assert.match(cookie, /HttpOnly/)
      assert.match(cookie, /SameSite=Lax/)
      assert.match(cookie, /Secure/)
      assert.doesNotMatch(cookie, /Domain=/)
      state.cookie = cookie.split(';')[0]
    }
    if (value?.csrfToken) state.csrf = value.csrfToken
    return { value, status: response.status, headers: response.headers }
  }
  return { state, call, begin: () => call('GET', staff ? '/staff/session' : '/session', undefined, 200) }
}

export function letter(dir, email, kind) {
  const messages = readdirSync(dir).map(file => {
    assert.equal(statSync(dir + '/' + file).mode & 0o777, 0o600)
    return JSON.parse(readFileSync(dir + '/' + file, 'utf8'))
  })
  const msg = messages.filter(m => m.email === email && m.kind === kind).sort((a,b) => b.created - a.created)[0]
  assert.ok(msg, 'expected local ' + kind)
  const url = new URL(msg.url)
  assert.equal(url.search, '')
  return { ...msg, token: new URLSearchParams(url.hash.slice(1)).get(kind) }
}

export async function buyerTests(t, base, db, config) {
  const mail = config.mailDir
  const a = client(base)
  const b = client(base)
  const email = 'test@example.org'
  const credentials = { email, password }
  await t.test('guest session, strict origin, CSRF, limits and input', async () => {
    const { value, headers } = await a.begin()
    assert.equal(value.actor.role, 'GUEST')
    assert.equal(headers.get('access-control-allow-origin'), web)
    assert.ok(Math.abs(Date.parse(value.expiresAt) - Date.now() - 7 * 86400000) < 5000)
    assert.equal((await a.begin()).value.csrfToken, value.csrfToken)
    assert.ok(!JSON.stringify(await db.session.findMany()).includes(a.state.cookie.split('=')[1]))
    await a.call('GET', '/me', undefined, 401)
    await a.call('GET', '/session', undefined, 403, { origin: stranger })
    await a.call('POST', '/accounts', credentials, 403, { 'x-csrf-token': '' })
    await a.call('POST', '/accounts', credentials, 403, { origin: 'null' })
    await a.call('POST', '/accounts', credentials, 415, { 'content-type': 'text/plain' })
    await a.call('POST', '/accounts', { ...credentials, role: 'OWNER' }, 400)
    await a.call('POST', '/accounts', { ...credentials, password: 'tiny' }, 400)
    await a.call('POST', '/accounts', { ...credentials, password: 'a'.repeat(20000) }, 413)
  })
  async function register(c, address) {
    await c.call('POST', '/accounts', { email: address.toUpperCase(), password }, 202)
    const { token } = letter(mail, address, 'verify')
    assert.ok(!JSON.stringify(await db.accountToken.findMany()).includes(token))
    return token
  }
  await t.test('one-time verification, credential checks and session rotation', async () => {
    const token = await register(a, email)
    await a.call('POST', '/sessions', credentials, 401)
    const verify = () => a.call('POST', '/account-verifications', { token, password }, null)
    assert.deepEqual((await Promise.all([verify(), verify()])).map(r => r.status).sort(), [200, 400])
    const user = await db.user.findUniqueOrThrow({ where: { email } })
    assert.match(user.passwordHash, /^\$argon2id\$/)
    assert.ok(!user.passwordHash.includes(password))
    await a.call('POST', '/accounts', { email, password: 'another long password' }, 202)
    const old = { ...a.state }
    const { value } = await a.call('POST', '/sessions', credentials, 200)
    assert.equal(value.actor.role, 'CUSTOMER')
    assert.notEqual(old.cookie, a.state.cookie)
    assert.notEqual(old.csrf, a.state.csrf)
    await a.call('GET', '/me', undefined, 401, { cookie: old.cookie })
    assert.equal((await a.call('GET', '/me', undefined, 200)).value.email, email)
    await a.call('PATCH', '/me', { name: 'Dewa', phone: '081234567890' }, 200)
    await a.call('PATCH', '/me', { email: 'other@example.org' }, 400)
  })
  await t.test('private profile, address ownership and logout', async () => {
    await b.begin()
    const other = 'else@example.org'
    const token = await register(b, other)
    await b.call('POST', '/account-verifications', { token, password }, 200)
    await b.call('POST', '/sessions', { email: other, password }, 200)
    const address = { label: 'Rumah', address: 'Jalan Canggu 12', zone: 'canggu' }
    await a.call('POST', '/me/addresses', { ...address, zone: 'invalid' }, 400)
    const { value } = await a.call('POST', '/me/addresses', address, 201)
    const route = '/me/addresses/' + value.id
    assert.deepEqual((await b.call('GET', '/me/addresses', undefined, 200)).value.items, [])
    await b.call('PATCH', route, { label: 'Toko' }, 404)
    await b.call('DELETE', route, undefined, 404)
    assert.equal((await a.call('PATCH', route, { label: 'Vila' }, 200)).value.label, 'Vila')
    await a.call('DELETE', route, undefined, 204)
    const previous = b.state.cookie
    await b.call('DELETE', '/sessions/current', undefined, 204)
    await b.call('GET', '/me', undefined, 401, { cookie: previous })
    assert.equal((await b.begin()).value.actor.role, 'GUEST')
  })
  await t.test('using another account’s letter ends any presenting login', async () => {
    const presenter = client(base)
    const other = 'third@example.org'
    await presenter.begin()
    await presenter.call('POST', '/sessions', credentials, 200)
    const token = await register(b, other)
    await presenter.call('POST', '/account-verifications', { token, password }, 200)
    const afterVerify = await presenter.call('GET', '/me', undefined, null)
    await presenter.begin()
    await presenter.call('POST', '/sessions', credentials, 200)
    await b.call('POST', '/password-resets', { email: other }, 202)
    const reset = letter(mail, other, 'reset')
    await presenter.call('POST', '/password-resets/confirm', { token: reset.token, password }, 200)
    const afterReset = await presenter.call('GET', '/me', undefined, null)
    assert.deepEqual([afterVerify.status, afterReset.status], [401, 401])
  })
  await t.test('unwritable inbox cannot disclose membership', async () => {
    config.mailDir = mail + '/' + readdirSync(mail)[0]
    try {
      const request = email => b.call('POST', '/password-resets', { email }, null)
      const known = await request(email)
      const absent = await request('nobody@example.org')
      assert.deepEqual([known.status, absent.status], [202, 202])
      assert.deepEqual(known.value, absent.value)
    } finally {
      config.mailDir = mail
    }
  })
  await t.test('reset is opaque, expires, single use and revokes every old session', async () => {
    await b.call('POST', '/sessions', credentials, 200)
    const request = address => a.call('POST', '/password-resets', { email: address }, 202)
    assert.deepEqual((await request('nobody@example.org')).value, (await request(email)).value)
    const reset = token => b.call('POST', '/password-resets/confirm', { token, password: password + '2' }, null)
    const initial = letter(mail, email, 'reset')
    await db.accountToken.updateMany({ data: { expiresAt: new Date(0) } })
    assert.equal((await reset(initial.token)).status, 400)
    await request(email)
    const { token } = letter(mail, email, 'reset')
    assert.equal((await reset(token)).status, 200)
    await a.call('GET', '/me', undefined, 401)
    await b.call('GET', '/me', undefined, 401)
    await b.begin()
    assert.equal((await reset(token)).status, 400)
    await b.call('POST', '/sessions', credentials, 401)
    await b.call('POST', '/sessions', { email, password: password + '2' }, 200)
    await db.session.updateMany({ data: { expiresAt: new Date(0) } })
    await b.call('GET', '/me', undefined, 401)
    await b.begin()
    const results = []
    for (let i = 0; i < 12; i++) results.push((await b.call('POST', '/sessions', credentials, null)).status)
    assert.ok(results.includes(429))
  })
}
