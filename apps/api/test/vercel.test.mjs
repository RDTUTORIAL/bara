import assert from 'node:assert/strict'
import { request } from 'node:http'
import { test } from 'node:test'
import { createApp } from '../dist/app.js'
import { readConfig } from '../dist/config.js'
import { Midtrans } from '../dist/payments/midtrans.js'

const env = {
  APP_ENV: 'vercel', NODE_ENV: 'production', BARA_SITE_DOMAIN: 'shop.bara.test',
  DATABASE_URL: 'postgresql://postgres.' + 'a'.repeat(20) + ':unit-value@aws-1-eu-west-1.pooler.supabase.com:6543/postgres',
  BARA_FACTOR_KEY: 'b'.repeat(64), PAYMENTS_MODE: 'disabled',
  R2_ACCOUNT_ID: 'c'.repeat(32), R2_BUCKET: 'bara', R2_ACCESS_KEY_ID: 'd'.repeat(32),
  R2_SECRET_ACCESS_KEY: 'e'.repeat(64), R2_PUBLIC_URL: 'https://pub.example.org',
}
const sandbox = {
  PAYMENTS_MODE: 'sandbox', MIDTRANS_MERCHANT_ID: 'TEST123',
  MIDTRANS_SERVER_KEY: 'SB-Mid-server-' + 'x~'.repeat(12), MIDTRANS_SIGNATURE_SECRET: 'test-signature-secret',
}

test('Vercel needs Supabase over the pooler, R2 and sandbox payments on one origin', () => {
  const config = readConfig({ ...env, ...sandbox })
  assert.equal(config.webOrigin, 'https://shop.bara.test')
  assert.equal(config.apiHost, 'shop.bara.test')
  assert.ok(config.midtrans)
  assert.equal(config.r2.publicUrl, 'https://shop.bara.test')
  for (const change of [
    { NODE_ENV: 'development' }, { BARA_SITE_DOMAIN: undefined }, { R2_ACCOUNT_ID: undefined }, { BARA_FACTOR_KEY: '' },
    { PAYMENTS_MODE: 'live' }, { DATABASE_URL: env.DATABASE_URL.replace('supabase.com', 'example.org') },
    { DATABASE_URL: env.DATABASE_URL + '?sslmode=disable' }, { DATABASE_URL: env.DATABASE_URL.replace('6543', '5433') },
    { DATABASE_URL: 'postgresql://bara:unit@127.0.0.1:1/bara' },
    { ...sandbox, MIDTRANS_SERVER_KEY: 'Mid-server-' + 'x'.repeat(24) },
  ]) assert.throws(() => readConfig({ ...env, ...change }), (e) => /Konfigurasi/.test(e.message) && !/unit-value/.test(e.message))
})

test('one origin accepts same-site reads and still refuses other sites and hosts', async (t) => {
  // Port 1 is closed, so an allowed request fails at the database instead of at the boundary.
  const app = await createApp({ ...readConfig(env), databaseUrl: 'postgresql://bara:unit@127.0.0.1:1/bara' })
  t.after(() => app.close())
  await app.listen(0, '127.0.0.1')
  const { port } = new URL(await app.getUrl())
  const send = (path, headers = {}, method = 'GET') =>
    new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port, path: '/api/v1' + path, method,
        headers: { Host: 'shop.bara.test', 'X-Forwarded-Proto': 'https', ...headers } }, (res) => {
        let body = ''
        res.on('data', (c) => (body += c)).on('end', () => resolve({ status: res.statusCode, ...JSON.parse(body || '{}') }))
      })
      req.on('error', reject).end()
    })
  const signed = { Cookie: '__Host-bara-shop=' + 'a'.repeat(43) }
  for (const headers of [{}, { 'Sec-Fetch-Site': 'same-origin' }, { Origin: 'https://shop.bara.test' }])
    assert.notEqual((await send('/me', { ...signed, ...headers })).code, 'FORBIDDEN')
  for (const [headers, method] of [
    [{ 'Sec-Fetch-Site': 'cross-site' }], [{ Origin: 'https://example.org' }], [{ Host: 'example.org' }],
    [{ 'X-Forwarded-Proto': 'http' }], [{}, 'PATCH'],
  ]) assert.equal((await send('/me', { ...signed, ...headers }, method)).code, 'FORBIDDEN')
})

test('Snap receives the notification address only on Vercel', async () => {
  for (const [config, expected] of [
    [readConfig({ ...env, ...sandbox }), 'https://shop.bara.test/api/v1/webhooks/midtrans'],
    [{ ...readConfig({ ...env, ...sandbox }), vercel: false }, undefined],
  ]) {
    let headers
    const gateway = new Midtrans(config, async (_, init) => {
      headers = init.headers
      return Response.json({ redirect_url: 'https://app.sandbox.midtrans.com/snap/v4/redirection/' + 'a'.repeat(20) })
    })
    await gateway.open('id', 'ref', 1000n, new Date(0), new Date(900_000))
    assert.equal(headers['X-Override-Notification'], expected)
  }
})
