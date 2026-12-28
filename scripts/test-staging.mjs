import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'
import { TOTP } from 'otpauth'

const domain = 'stage.bara.test'
const project = 'bara-smoke-' + randomBytes(8).toString('hex')
const dir = mkdtempSync(join(tmpdir(), project + '-'))
const secret = () => randomBytes(32).toString('hex')
const env = {
  ...process.env,
  BARA_STAGE_DOMAIN: domain,
  BARA_DB_PASSWORD: secret(),
  BARA_FACTOR_KEY: secret(),
  PAYMENTS_MODE: 'disabled',
  MIDTRANS_MERCHANT_ID: '',
  MIDTRANS_SERVER_KEY: '',
  MIDTRANS_SIGNATURE_SECRET: '',
}
const compose = (...args) =>
  execFileSync(
    'docker',
    [
      'compose',
      '--env-file',
      '/dev/null',
      '-p',
      project,
      '-f',
      'infrastructure/staging/compose.yaml',
      '-f',
      dir + '/override.yaml',
      ...args,
    ],
    { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
  ).trim()

// Stand in for the static host without changing the VPS reverse proxy.
writeFileSync(
  dir + '/Caddyfile',
  `{
  local_certs
  auto_https disable_redirects
}
${readFileSync('infrastructure/staging/Caddyfile', 'utf8')}
${domain}, wrong.${domain} {
  root * /srv/web
  try_files {path} /index.html
  file_server
}
`,
)
writeFileSync(
  dir + '/override.yaml',
  `services:
  caddy:
    ports: !override ["127.0.0.1::443"]
    volumes:
      - "${dir}/Caddyfile:/etc/caddy/Caddyfile:ro"
      - "${dir}/web:/srv/web:ro"
`,
)

let browser
try {
  compose('config', '--quiet')
  execFileSync('npm', ['run', 'build:staging', '--', '--outDir', join(dir, 'web')], {
    env: { ...process.env, VITE_STAGE_DOMAIN: domain },
    stdio: 'inherit',
  })
  compose('build', 'api')
  compose('up', '-d', '--wait', 'db')
  for (const cmd of ['db:migrate', 'db:seed']) compose('run', '--rm', '--no-deps', 'api', 'npm', 'run', cmd)
  compose('up', '-d', 'api', 'caddy')
  const port = compose('port', 'caddy', '443').match(/^127\.0\.0\.1:(\d+)$/)[1]
  const api = 'api.' + domain
  const url = 'https://' + api
  const ca = dir + '/root.crt'
  const https = (...args) =>
    execFileSync(
      'curl',
      [
        '--noproxy',
        '*',
        '--cacert',
        ca,
        '--connect-to',
        api + ':443:127.0.0.1:' + port,
        '--max-time',
        '4',
        '-s',
        ...args,
      ],
      { encoding: 'utf8' },
    )
  for (let attempt = 1; ; attempt++) {
    try {
      compose('cp', 'caddy:/data/caddy/pki/authorities/local/root.crt', ca)
      const body = https('-f', url + '/health/ready')
      assert.equal(JSON.parse(body).status, 'ok')
      break
    } catch {
      if (attempt === 20) throw new Error('API staging tidak siap lewat HTTPS.')
      await delay(1000)
    }
  }
  // All DNS overrides and certificate exceptions are confined to this disposable browser.
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--no-proxy-server', '--host-resolver-rules=' + ['', '*.'].map((sub) => 'MAP ' + sub + domain + ' 127.0.0.1:' + port).join(',')],
  })
  const context = await browser.newContext({ ignoreHTTPSErrors: true, reducedMotion: 'reduce' })
  context.setDefaultTimeout(12000)
  const errors = []
  context.on('page', (page) => {
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
  })
  const page = await context.newPage()
  const web = 'https://' + domain
  // New container interfaces can abort Chromium's first request. Later failures still count.
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto('https://wrong.' + domain + '/akun')
      break
    } catch (error) {
      if (attempt === 5 || !/ERR_NETWORK_CHANGED/.test(error.message)) throw error
      await delay(1000)
    }
  }
  errors.length = 0
  await page.getByRole('heading', { name: 'Alamat situs tidak sesuai' }).waitFor()
  assert.equal((await context.cookies(url)).length, 0)
  await page.goto(web + '/akun')
  await page.getByRole('heading', { name: 'Masuk ke BARA' }).waitFor()
  const denied = https('-i', '-H', 'Origin: https://wrong.' + domain, url + '/api/v1/staff/session')
  assert.match(denied, /^HTTP\/\S+ 403/)
  assert.doesNotMatch(denied, /access-control-allow-origin/i)

  compose('exec', '-T', 'api', 'node', 'apps/api/dist/owner.js', 'owner@example.org')
  // Only this ephemeral project's single synthetic invitation. Never log the token.
  const invite = JSON.parse(
    compose(
      'exec',
      '-T',
      'api',
      'node',
      '--input-type=module',
      '-e',
      `
    import {readConfig} from './apps/api/dist/config.js'
    import {readFileSync,readdirSync} from 'node:fs'
    const {mailDir} = readConfig(process.env)
    process.stdout.write(readFileSync(mailDir + '/' + readdirSync(mailDir)[0]))
  `,
    ),
  )
  assert.equal(new URL(invite.url).origin, web)
  await page.goto(invite.url)
  await page.locator('[name=password]').fill(secret())
  await page.locator('[name=code]').fill(new TOTP({ secret: await page.locator('.enrollment code').innerText() }).generate())
  await page.getByRole('button', { name: 'Aktifkan', exact: true }).click()
  await page.getByText('Terhubung langsung').waitFor()
  // Observe a real frame on the application's own stream, beyond the opening headers.
  const network = await context.newCDPSession(page)
  await network.send('Network.enable')
  let heartbeat = false
  network.on('Network.eventSourceMessageReceived', ({ eventName, data }) => {
    if (eventName === 'heartbeat' && data === '{}') heartbeat = true
  })
  await page.reload()
  await page.getByText('Terhubung langsung').waitFor()
  for (let i = 0; i < 16 && !heartbeat; i++) await delay(1000)
  assert.ok(heartbeat, 'Chromium must receive an SSE heartbeat through Caddy')
  const cookies = await context.cookies(url)
  for (const site of ['shop', 'staff']) {
    const cookie = cookies.find((c) => c.name === '__Host-bara-' + site)
    assert.ok(cookie?.httpOnly && cookie.secure && cookie.domain === api && cookie.sameSite === 'Lax')
  }
  assert.equal((await context.cookies(web)).length, 0)
  assert.deepEqual(errors, [])
  console.log('HTTPS staging OK — web pelanggan dan staf, API, cookie, CORS, heartbeat SSE dan muat ulang.')
} finally {
  await browser?.close()
  try {
    compose('down', '--volumes', '--rmi', 'local', '--remove-orphans')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
