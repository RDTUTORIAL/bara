import assert from 'node:assert/strict'
import { createServer } from 'node:net'
import { once } from 'node:events'
import test from 'node:test'
import { deliver } from '../dist/access/mail.js'
import { readConfig } from '../dist/config.js'

const stage = {
  APP_ENV: 'staging', NODE_ENV: 'production', PAYMENTS_MODE: 'disabled', BARA_STAGE_DOMAIN: 'stage.example.org',
  BARA_FACTOR_KEY: 'a'.repeat(64), DATABASE_URL: 'postgresql://bara:' + 'b'.repeat(64) + '@db:5432/bara_staging',
}

test('staging accepts only authenticated, encrypted SMTP with a plain sender address', () => {
  assert.equal(readConfig({ ...stage, BARA_SMTP_URL: '', BARA_MAIL_FROM: '' }).smtp, undefined)
  const read = (url, from = 'halo@example.org') => readConfig({ ...stage, BARA_SMTP_URL: url, BARA_MAIL_FROM: from }).smtp
  assert.deepEqual(read('smtp://user:p%40ss@mail.example.org'), {
    host: 'mail.example.org', port: 587, secure: false, requireTLS: true,
    auth: { user: 'user', pass: 'p@ss' }, from: 'BARA <halo@example.org>',
  })
  assert.equal(read('smtps://user:pass@mail.example.org').port, 465)
  for (const url of ['https://user:pass@mail.example.org', 'smtp://mail.example.org', 'nonsense'])
    assert.throws(() => read(url), /Konfigurasi staging/)
  for (const from of ['', 'halo', 'a@example.org>\r\nBcc: b@example.org'])
    assert.throws(() => read('smtp://user:pass@mail.example.org', from), /Konfigurasi staging/)
})

test('letters go through SMTP with their link and failures reach the caller', async t => {
  let message = '', accept = true
  const server = createServer(socket => {
    let body = false
    socket.write('220 test\r\n')
    socket.on('error', () => {})
    socket.on('data', chunk => {
      const text = chunk.toString()
      if (body) {
        message += text
        if (message.endsWith('\r\n.\r\n')) { body = false; socket.write('250 stored\r\n') }
      } else if (/^RCPT/i.test(text) && !accept) socket.write('550 refused\r\n')
      else if (/^DATA/i.test(text)) { body = true; socket.write('354 go\r\n') }
      else if (/^QUIT/i.test(text)) socket.end('221 bye\r\n')
      else socket.write('250 ok\r\n')
    })
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const config = {
    ...readConfig(stage),
    smtp: { host: '127.0.0.1', port: server.address().port, secure: false, from: 'BARA <halo@example.org>' },
  }
  const token = 't'.repeat(43)
  await deliver(config, 'staf@example.org', 'invite', token)
  const plain = message.replace(/=\r\n/g, '').replace(/=3D/g, '=')
  assert.match(plain, /^To: staf@example\.org/m)
  assert.ok(plain.includes('https://staff.stage.example.org/staf#invite=' + token))
  accept = false
  await assert.rejects(deliver(config, 'staf@example.org', 'reset', token))
})
