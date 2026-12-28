import { sandbox,redirectUrl } from './payments.mjs'
import { PaymentWorker } from '../dist/payments/worker.js'
import { historyTests } from './history.mjs'
import { staffTests } from './staff.mjs'
import { buyerTests } from './access.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { test } from 'node:test'
import { createApp } from '../dist/app.js'
import { readConfig } from '../dist/config.js'
import { Database } from '../dist/database.js'

test('a disposable PostgreSQL survives repeated migrations, seed and an outage', async t => {
  const password = randomBytes(24).toString('hex')
  const project = 'bara-test-' + randomBytes(8).toString('hex')
  // Docker would select a new port on restart if the mapping used port 0.
  const socket = createServer().listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const port = String(socket.address().port)
  socket.close()
  await once(socket, 'close')
  function compose(...args) {
    return execFileSync('docker', [
      'compose', '-p', project, '-f', '../../infrastructure/compose.yaml', ...args,
    ], {
      env: { ...process.env, BARA_DB_PASSWORD: password, BARA_DB_NAME: 'bara_test', BARA_DB_PORT: port },
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
    }).trim()
  }
  // Only this randomly named test project's volume is disposable.
  t.after(() => compose('down', '--volumes'))
  compose('up', '-d', '--wait', '--wait-timeout', '60')
  const address = compose('port', 'db', '5432')
  assert.equal(address, '127.0.0.1:' + port)
  const env = {
    ...process.env, APP_ENV: 'test', NODE_ENV: 'test', PAYMENTS_MODE: 'disabled',
    DATABASE_URL: 'postgresql://bara:' + password + '@' + address + '/bara_test',
  }
  const config = readConfig(env)
  config.mailDir = mkdtempSync(join(tmpdir(), 'bara-mail-'))
  config.mediaDir = mkdtempSync(join(tmpdir(), 'bara-media-'))
  t.after(() => rmSync(config.mediaDir, { recursive: true, force: true }))
  t.after(() => rmSync(config.mailDir, { recursive: true, force: true }))
  let time='17:01'
  const clock = { set(value) { time=value } }
  const now = () => new Date('2026-12-16T'+time+':00+08:00')
  clock.now = now
  const browser = process.env.BARA_ACCESS_BROWSER==='1'
  let snap
  const settled = new Map()
  if(browser)config.midtrans=sandbox
  const transport=async(url,options)=>{
    if(url.endsWith('/snap/v1/transactions')){
      snap=JSON.parse(options.body).transaction_details
      return Response.json({redirect_url:redirectUrl},{status:201})
    }
    const payment = settled.get(url.split('/').at(-2))
    if(payment && url.endsWith('/status')) return Response.json(payment)
    return Response.json({status_code:'404'},{status:404})
  }
  let app = await createApp(config, now, browser ? transport : undefined)
  async function settle(){
    const payment = {
      status_code:'200',merchant_id:sandbox.merchantId,transaction_id:'txn-'+snap.order_id,order_id:snap.order_id,
      gross_amount:snap.gross_amount+'.00',currency:'IDR',transaction_status:'settlement',
      payment_type:'qris',settlement_time:new Date(now().getTime()+7*3600000).toISOString().slice(0,19).replace('T',' ')
    }
    settled.set(payment.order_id,payment)
    settled.set(payment.transaction_id,payment)
    clock.set(settled.size===2?'17:02':'17:03')
    await app.get(PaymentWorker).tick()
  }
  const db = new Database(config.databaseUrl)
  t.after(async () => {
    await app.close()
    await db.$disconnect()
  })
  await app.listen(0, '127.0.0.1')
  const base = await app.getUrl()
  async function probe(route, expected) {
    const response = await fetch(base + '/health/' + route, { signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, expected)
    assert.deepEqual(await response.json(), { status: expected === 200 ? 'ok' : 'unavailable' })
  }
  function prisma(...args) {
    execFileSync('prisma', args, { env, stdio: 'inherit', timeout: 60000 })
  }

  await probe('ready', 503)
  prisma('migrate', 'deploy')
  prisma('migrate', 'deploy')
  await probe('ready', 200)
  const denied = await createApp(readConfig({
    ...env, DATABASE_URL: env.DATABASE_URL.replace(password, 'incorrect'),
  }))
  try {
    await denied.listen(0, '127.0.0.1')
    const response = await fetch(await denied.getUrl() + '/health/ready', { signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { status: 'unavailable' })
  } finally {
    await denied.close()
  }
  prisma('db', 'seed')

  const key = { productSlug_sizeCm: { productSlug: 'margherita', sizeCm: 28 } }
  assert.equal((await db.variant.findUniqueOrThrow({ where: key })).price, 85000)
  await db.variant.update({ where: key, data: { price: 87000 } })
  const zoneKey = { code: 'canggu' }
  assert.equal((await db.deliveryZone.findUniqueOrThrow({ where: zoneKey })).fee, 15000)
  await db.deliveryZone.update({ where: zoneKey, data: { name: 'Canggu Baru', fee: 17000 } })
  prisma('db', 'seed')
  assert.equal((await db.variant.findUniqueOrThrow({ where: key })).price, 87000)

  const store = await db.storeSettings.findFirstOrThrow()
  assert.deepEqual([store.timeZone, store.opensAtMinute, store.closesAtMinute, store.paused],
    ['Asia/Makassar', 960, 1380, true])
  assert.equal(await db.storeSettings.count(), 1)
  assert.equal(await db.product.count(), 5)
  assert.equal(await db.variant.count(), 9)
  assert.equal(await db.option.count(), 14)
  assert.equal(await db.productOption.count(), 23)
  assert.equal(await db.deliveryZone.count(), 6)
  const [role] = await db.$queryRaw`SELECT rolsuper, rolcreatedb, rolcreaterole
    FROM pg_roles WHERE rolname = current_user`
  assert.deepEqual(role, { rolsuper: false, rolcreatedb: false, rolcreaterole: false })
  const canggu = await db.deliveryZone.findUniqueOrThrow({ where: { code: 'canggu' } })
  assert.deepEqual([canggu.name, canggu.fee, canggu.minMinutes, canggu.maxMinutes], ['Canggu Baru', 17000, 20, 30])

  const duplicate = { ...key.productSlug_sizeCm, price: 1 }
  await assert.rejects(db.variant.create({ data: duplicate }), { code: 'P2002' })
  await assert.rejects(db.variant.update({ where: key, data: { price: -1 } }), /variant_price/)
  await assert.rejects(db.deliveryZone.update({
    where: { code: 'canggu' }, data: { maxMinutes: 10 },
  }), /zone_estimate/)
  await assert.rejects(db.productOption.create({
    data: { productSlug: 'racik', kind: 'extra', code: 'basil', price: 5000 },
  }), /option_compatibility/)
  await assert.rejects(db.variant.create({
    data: { productSlug: 'racik', sizeCm: 33, price: 100000 },
  }), /variant_size/)

  await db.variant.update({ where: key, data: { price: 85000 } })
  await db.deliveryZone.update({ where: zoneKey, data: { name: 'Canggu', fee: 15000 } })
  if (process.env.BARA_ACCESS_BROWSER === '1') {
    const { accessBrowser } = await import('../../../tests/access.mjs')
    // Keep the public limits intact. Start the next scenario with a fresh API
    // on the same port and verify that the order and staff sessions survive.
    async function restart() {
      await app.close()
      app = await createApp(config, now, transport)
      await app.listen(Number(new URL(base).port), '127.0.0.1')
    }
    await t.test('account and staff screens in Chromium', t => accessBrowser(t, base, db, config, settle, restart))
    return
  }
  await buyerTests(t, base, db, config)
  await staffTests(t, base, db, config, clock)
  // Use a fresh API process boundary after the suite that deliberately exhausts login limits.
  const fresh = await createApp(config, now)
  try {
    await fresh.listen(0, '127.0.0.1')
    await historyTests(t, await fresh.getUrl(), db, clock)
  } finally {
    await fresh.close()
  }
  compose('stop', 'db')
  await probe('live', 200)
  await probe('ready', 503)
  compose('start', '--wait', '--wait-timeout', '60', 'db')
  assert.equal(compose('port', 'db', '5432'), address)
  await probe('ready', 200)
})
