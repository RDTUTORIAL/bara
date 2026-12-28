import assert from 'node:assert/strict'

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

export async function buyerTests(t, base, db) {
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
  await t.test('registration signs in at once, one account per email and session rotation', async () => {
    const guest = { ...a.state }
    const body = { email: email.toUpperCase(), password }
    const { value } = await a.call('POST', '/accounts', body, 201)
    assert.equal(value.actor.role, 'CUSTOMER')
    assert.notEqual(guest.cookie, a.state.cookie)
    assert.notEqual(guest.csrf, a.state.csrf)
    await a.call('GET', '/me', undefined, 401, { cookie: guest.cookie })
    const user = await db.user.findUniqueOrThrow({ where: { email } })
    assert.match(user.passwordHash, /^\$argon2id\$/)
    assert.ok(!user.passwordHash.includes(password))
    await b.begin()
    const again = await b.call('POST', '/accounts', { email, password: 'another long password' }, 409)
    assert.equal(again.value.fields[0].path, 'email')
    const race = await Promise.all([1, 2].map(async () => {
      const c = client(base)
      await c.begin()
      return (await c.call('POST', '/accounts', { email: 'race@example.org', password }, null)).status
    }))
    assert.deepEqual(race.sort(), [201, 409])
    const old = { ...a.state }
    await a.call('POST', '/sessions', { email, password: 'wrong password' }, 401)
    assert.equal((await a.call('POST', '/sessions', credentials, 200)).value.actor.role, 'CUSTOMER')
    await a.call('GET', '/me', undefined, 401, { cookie: old.cookie })
    assert.equal((await a.call('GET', '/me', undefined, 200)).value.email, email)
    await a.call('PATCH', '/me', { name: 'Dewa', phone: '081234567890' }, 200)
    await a.call('PATCH', '/me', { email: 'other@example.org' }, 400)
  })
  await t.test('private profile, address ownership and logout', async () => {
    await b.call('POST', '/accounts', { email: 'else@example.org', password }, 201)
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
  await t.test('expired sessions end and repeated logins are limited', async () => {
    await b.call('POST', '/sessions', credentials, 200)
    await db.session.updateMany({ data: { expiresAt: new Date(0) } })
    await b.call('GET', '/me', undefined, 401)
    await b.begin()
    const results = []
    for (let i = 0; i < 12; i++) results.push((await b.call('POST', '/sessions', { email, password: 'wrong password' }, null)).status)
    assert.ok(results.includes(429))
  })
}
