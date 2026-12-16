import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readConfig } from '../dist/config.js'
const env = {
  APP_ENV: 'development',
  DATABASE_URL: 'postgresql://bara:unit@127.0.0.1:1/bara',
  BARA_FACTOR_KEY: 'f'.repeat(64),
  PAYMENTS_MODE: 'sandbox',
  MIDTRANS_MERCHANT_ID: 'TEST123',
  MIDTRANS_SIGNATURE_SECRET: 'test-signature-secret',
  MIDTRANS_SERVER_KEY: 'SB-Mid-server-' + 'x'.repeat(24),
}
test('sandbox needs both sandbox credentials, never accepts live or ambiguous settings', () => {
  assert.equal(readConfig(env).midtrans.merchantId, 'TEST123')
  for (const change of [
    { MIDTRANS_SERVER_KEY: 'Mid-server-' + 'x'.repeat(24) },
    { MIDTRANS_MERCHANT_ID: '' },
    { MIDTRANS_SIGNATURE_SECRET: '' },
    { PAYMENTS_MODE: 'live' },
    { NODE_ENV: 'production' },
    { MIDTRANS_SERVER_KEY: '' },
  ])
    assert.throws(() => readConfig({ ...env, ...change }), /Konfigurasi lokal/)
  assert.equal(readConfig({ ...env, PAYMENTS_MODE: 'disabled' }).midtrans, undefined)
})
test('only whole IDR and a hosted Snap sandbox URL are valid', async () => {
  const { rupiah, redirect } = await import('../dist/payments/midtrans.js')
  for (const n of ['100000', '100000.00', '100000.0']) assert.equal(rupiah(n), 100000n)
  for (const n of ['1e5', '10.001', '-5', '2.1', '1.', '100000.00abc', '9007199254740992'])
    assert.equal(rupiah(n), null)
  for (const url of [
    'http://app.sandbox.midtrans.com/snap/v2/vtweb/abc',
    'https://app.midtrans.com/snap/v2/vtweb/abc',
    'https://app.sandbox.midtrans.com.example.org/abc',
    'https://user@app.sandbox.midtrans.com/snap/v2/vtweb/abc',
    'https://app.sandbox.midtrans.com/evil',
  ])
    assert.throws(() => redirect(url))
})
