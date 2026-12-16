import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { createApp } from '../dist/app.js'
import { readConfig } from '../dist/config.js'

const env = {
  APP_ENV: 'test',
  PAYMENTS_MODE: 'disabled',
  DATABASE_URL: 'postgresql://bara:private-test-value@127.0.0.1:1/bara_test',
}

test('local startup rejects missing, remote or unsafe configuration without disclosing it', () => {
  const config = readConfig(env)
  assert.equal(config.port, 3000)
  assert.equal(config.databaseUrl, env.DATABASE_URL)
  for (const change of [
    { APP_ENV: undefined }, { APP_ENV: 'production' }, { NODE_ENV: 'production' },
    { PAYMENTS_MODE: undefined }, { PAYMENTS_MODE: 'live' }, { PAYMENTS_MODE: 'sandbox' },
    { API_PORT: '0' }, { API_PORT: '65536' }, { API_PORT: '3e3' },
    { DATABASE_URL: undefined }, { DATABASE_URL: 'invalid' },
    { DATABASE_URL: env.DATABASE_URL.replace('127.0.0.1', 'example.org') },
    { DATABASE_URL: env.DATABASE_URL.replace('private-test-value', '') },
    { DATABASE_URL: env.DATABASE_URL.replace('bara_test', 'bara') },
    { DATABASE_URL: env.DATABASE_URL + '?host=example.org' },
  ]) {
    assert.throws(() => readConfig({ ...env, ...change }), /Konfigurasi lokal tidak valid/)
  }
  const result = spawnSync(process.execPath, ['dist/main.js'], {
    env: { ...env, PAYMENTS_MODE: 'live' }, encoding: 'utf8', timeout: 5000,
  })
  assert.equal(result.status, 1)
  assert.doesNotMatch(result.stderr + result.stdout, /private-test-value|postgresql:|node_modules/)
})

test('live stays available while readiness fails closed and orders reject an untrusted origin', async t => {
  const app = await createApp(readConfig(env))
  t.after(() => app.close())
  await app.listen(0, '127.0.0.1')
  const base = await app.getUrl()
  for (const [route, status, body] of [
    ['live', 200, { status: 'ok' }],
    ['ready', 503, { status: 'unavailable' }],
    ['live', 200, { status: 'ok' }],
  ]) {
    const res = await fetch(base + '/health/' + route, { signal: AbortSignal.timeout(5000) })
    assert.equal(res.status, status)
    assert.deepEqual(await res.json(), body)
    assert.equal(res.headers.get('cache-control'), 'no-store')
  }
  assert.equal((await fetch(base + '/api/v1/orders', { method: 'POST' })).status, 403)
})

test('staging only accepts its isolated database, HTTPS origins and sandbox payments', () => {
  const stage = {
    APP_ENV: 'staging', NODE_ENV: 'production', BARA_STAGE_DOMAIN: 'stage.bara.test',
    DATABASE_URL: 'postgresql://bara:' + 'a'.repeat(64) + '@db:5432/bara_staging',
    BARA_FACTOR_KEY: 'b'.repeat(64), PAYMENTS_MODE: 'disabled',
  }
  const config = readConfig(stage)
  assert.equal(config.shopOrigin, 'https://shop.stage.bara.test')
  assert.equal(config.staffOrigin, 'https://staff.stage.bara.test')
  assert.equal(config.apiHost, 'api.stage.bara.test')
  const sandbox = {
    ...stage, PAYMENTS_MODE: 'sandbox', MIDTRANS_MERCHANT_ID: 'test-merchant',
    MIDTRANS_SERVER_KEY: 'SB-Mid-server-' + 'a'.repeat(24), MIDTRANS_SIGNATURE_SECRET: 'c'.repeat(32),
  }
  assert.ok(readConfig(sandbox).midtrans)
  assert.throws(() => readConfig({ ...sandbox, MIDTRANS_SERVER_KEY: 'Mid-server-' + 'a'.repeat(24) }))
  for (const change of [
    {NODE_ENV:'development'}, {API_PORT:'4000'}, {APP_ENV:'development'}, {PAYMENTS_MODE:'live'},
    {BARA_FACTOR_KEY:''}, {DATABASE_URL:env.DATABASE_URL}, {DATABASE_URL:stage.DATABASE_URL+'?host=other'},
    {DATABASE_URL:stage.DATABASE_URL.replace('a'.repeat(64), 'short')},
    ...[undefined,'localhost','*.test','stage..org','a.org/','bad-.org','a.org:443','127.0.0.1',
      'a.org\nother.org','https://a.org','a.org@b.org'].map(BARA_STAGE_DOMAIN => ({BARA_STAGE_DOMAIN})),
  ]) assert.throws(() => readConfig({...stage,...change}), /Konfigurasi/)
})
