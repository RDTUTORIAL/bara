import { operationsBrowser } from './operations.mjs'
import { redirectUrl } from '../apps/api/test/payments.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { client, letter, password } from '../apps/api/test/access.mjs'
import { code } from '../apps/api/test/staff.mjs'
import { firstOwner } from '../apps/api/dist/access/staff.js'

export async function accessBrowser(t, base, db, config, settle, restart) {
  const root = fileURLToPath(new URL('../', import.meta.url))
  for (const staff of [false, true]) {
    const server = await createServer({
      root,
      cacheDir: 'node_modules/.vite-access-' + (staff ? 'staff' : 'shop'),
      mode: staff ? 'staff' : 'development',
      server: { host: '127.0.0.1', port: 0, hmr: false },
      define: { 'import.meta.env.VITE_API_PORT': JSON.stringify(new URL(base).port) },
    })
    t.after(() => server.close())
    await server.listen()
    config[staff ? 'staffOrigin' : 'shopOrigin'] = 'http://127.0.0.1:' + server.httpServer.address().port
  }
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' })
  const errors = []
  ctx.setDefaultTimeout(8000)
  ctx.on('page', (page) => {
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text() + ' ' + msg.location().url.split('?')[0])
    })
  })
  const page = await ctx.newPage()
  const email = 'pizza@example.org'
  const button = (name) => page.getByRole('button', { name, exact: true }).click()
  const fill = (name, value) => page.locator('[name="' + name + '"]').fill(value)
  const heading = (name) => page.getByRole('heading', { name, exact: true }).waitFor()
  const size = async (width, name) => {
    await page.setViewportSize({ width, height: 820 })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      name + width,
    )
    if (process.env.BARA_CAPTURES)
      await page.screenshot({ path: process.env.BARA_CAPTURES + '/' + name + width + '.png' })
  }

  await page.goto(config.shopOrigin + '/akun')
  await heading('Masuk ke BARA')
  await size(360, 'login')
  await button('Buat akun')
  await fill('email', email)
  await fill('password', password)
  await button('Daftar')
  await page.getByText(/Cek kotak surat/).waitFor()
  await page.goto(letter(config.mailDir, email, 'verify').url)
  await heading('Verifikasi email')
  assert.equal(new URL(page.url()).hash, '')
  await fill('password', password)
  await button('Verifikasi')
  await heading('Masuk ke BARA')
  await fill('email', email)
  await fill('password', password)
  await page.keyboard.press('Enter')
  await heading('Akun saya')
  await fill('name', 'Made')
  await fill('phone', '081234567890')
  await button('Simpan profil')
  await page.getByText('Profil tersimpan.').waitFor()
  await fill('label', 'Rumah')
  await fill('address', 'Jalan Raya Canggu 15')
  await button('Simpan alamat')
  await page.getByText('Jalan Raya Canggu 15').waitFor()
  const setCanggu = (active) => db.deliveryZone.update({ where: { code: 'canggu' }, data: { active } })
  await setCanggu(false)
  await page.reload()
  await button('Ubah')
  const area = page.locator('select[name=zone]')
  assert.equal(
    await area.inputValue(),
    '',
    'An inactive saved zone must not switch to the first remaining zone',
  )
  assert.equal(await area.evaluate((el) => el.checkValidity()), false)
  await area.selectOption('berawa')
  assert.equal(await area.inputValue(), 'berawa')
  await button('Batal')
  await setCanggu(true)
  await page.reload()
  await heading('Akun saya')
  await page.getByText('Jalan Raya Canggu 15').waitFor()
  assert.equal(await page.locator('[name=name]').inputValue(), 'Made')
  for (const width of [360, 768, 1024, 1440, 1920]) await size(width, 'account')
  await page.goto(config.shopOrigin + '/menu/matah')
  await page.locator('[data-add]').click()
  await button('Checkout')
  await page.getByRole('link', { name: 'Gunakan data akun' }).click()
  await page.getByRole('link', { name: 'Pakai data di checkout' }).click()
  await page.locator('[data-route="/akun"]').waitFor({ state: 'detached' })
  await page.locator('[name=name]').waitFor()
  await page.waitForFunction(() => document.querySelector('[name=name]')?.value === 'Made')
  assert.equal(await page.locator('[name=phone]').inputValue(), '081234567890')
  await page.locator('form button[type=submit]').click()
  await page.locator('[name=saved]').selectOption({ label: 'Rumah' })
  assert.equal(await page.locator('[name=address]').inputValue(), 'Jalan Raya Canggu 15')
  await page.locator('[data-cart]').click()
  await button('Checkout')
  await page.waitForURL('**/checkout')
  await page.locator('[name=name]').waitFor()
  assert.equal(await page.locator('[name=saved]').count(), 0)
  assert.equal(await page.locator('[name=phone]').inputValue(), '')
  await page.goto(config.shopOrigin + '/checkout?akun=1')
  await page.waitForFunction(() => document.querySelector('[name=name]')?.value === 'Made')
  await db.session.updateMany({ where: { staff: false }, data: { revokedAt: new Date() } })
  await page.waitForFunction(() => document.querySelector('[name=name]')?.value === '')
  assert.equal(await page.locator('[name=phone]').inputValue(), '')
  await page.goto(config.shopOrigin + '/akun')
  await heading('Masuk ke BARA')
  await fill('email', email)
  await fill('password', password)
  await button('Masuk')
  await heading('Akun saya')
  const other = await browser.newPage({ reducedMotion: 'reduce' })
  other.setDefaultTimeout(8000)
  other.on('pageerror', (error) => errors.push(error.message))
  await other.goto(config.shopOrigin + '/akun')
  await other.getByRole('button', { name: 'Buat akun' }).click()
  await other.locator('[name=email]').fill('second@example.org')
  await other.locator('[name=password]').fill(password)
  await other.getByRole('button', { name: 'Daftar' }).click()
  await other.getByText(/Cek kotak surat/).waitFor()
  await other.close()
  await page.bringToFront()
  await page.goto(letter(config.mailDir, 'second@example.org', 'verify').url)
  await heading('Verifikasi email')
  await fill('password', password)
  await button('Verifikasi')
  await heading('Masuk ke BARA')
  assert.equal(await page.getByText(email).count(), 0)
  await fill('email', email)
  await fill('password', password)
  await button('Masuk')
  await button('Keluar')
  await heading('Masuk ke BARA')
  await button('Lupa sandi?')
  await fill('email', email)
  await button('Kirim tautan')
  await page.getByText(/Cek kotak surat/).waitFor()
  await page.goto(letter(config.mailDir, email, 'reset').url)
  await heading('Sandi baru')
  await fill('password', password + '2')
  await button('Simpan sandi')
  await heading('Masuk ke BARA')
  await size(1440, 'login')
  const owner = 'first@example.org'
  await firstOwner(db, config, owner)
  const invitation = letter(config.mailDir, owner, 'invite')
  await page.goto(invitation.url)
  await heading('Aktifkan akses staf')
  assert.equal(new URL(page.url()).hash, '')
  await fill('password', password)
  invitation.secret = await page.locator('.enrollment code').innerText()
  await fill('code', code(invitation.secret))
  await button('Aktifkan')
  const visit = (path) => page.goto(config.staffOrigin + '/staf' + path)
  await heading('Ringkasan')
  await size(360, 'staff')
  await button('Buka navigasi')
  await page.getByRole('link', { name: 'Jadwal dan kuota', exact: true }).click()
  await fill('hour-17', '3')
  await fill('limit-margherita', '6')
  await fill('limit-racik', '5')
  await button('Simpan jadwal')
  await page.getByText('Jadwal tersimpan.').waitFor()
  await visit('')
  await button('Buka layanan')
  await page.getByText('Layanan dibuka.').waitFor()
  await visit('/menu')
  await page.getByRole('link', { name: /^Margherita Bedugul/ }).click()
  await page.locator('[name=price-28]').scrollIntoViewIfNeeded()
  await size(360, 'price')
  const buyers = await browser.newContext({ viewport: { width: 360, height: 820 }, reducedMotion: 'reduce' })
  const buyer = await buyers.newPage()
  buyer.setDefaultTimeout(9000)
  buyer.on('pageerror', (error) => errors.push(error.message))
  buyer.on('console', (msg) => {
    if (msg.type() === 'error' && !/Failed to load resource: .*status of (409|503) /.test(msg.text()))
      errors.push(msg.text() + ' ' + msg.location().url.split('?')[0])
  })
  await buyer.goto(config.shopOrigin + '/menu/margherita')
  await buyer.locator('[data-add]').click()
  await buyer.getByRole('button', { name: 'Checkout' }).click()
  await buyer.locator('[name=name]').fill('Wayan')
  await buyer.locator('[name=phone]').fill('081234567890')
  const next = buyer.locator('form button[type=submit]')
  await next.click()
  await buyer.locator('[name=address]').fill('Jalan Raya Canggu 1')
  await buyer.locator('[name=time]').selectOption('ASAP')
  assert.equal(await buyer.locator('[name=time] option:checked').innerText(), 'Segera')
  await next.click()
  await buyer.getByText(/Berlaku sampai/).waitFor()
  const total = buyer.locator('form [data-quote-total]')
  assert.match(await total.innerText(), /100\.000/)
  await fill('price-28', '90000')
  await button('Simpan Margherita Bedugul')
  await page.getByText('Margherita Bedugul tersimpan.').waitFor()
  await buyer.bringToFront()
  await next.click()
  await buyer.getByText(/Harga atau layanan berubah/).waitFor()
  assert.match(await total.innerText(), /105\.000/)
  assert.equal(await buyer.getByText(/Total disetujui/).count(), 0)
  for (const width of [360, 768, 1024, 1440, 1920]) {
    await buyer.setViewportSize({ width, height: 820 })
    assert.ok(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await buyer.evaluate(() => scrollTo(0, 0))
    if (process.env.BARA_CAPTURES)
      await buyer.screenshot({ path: process.env.BARA_CAPTURES + '/quote' + width + '.png', fullPage: true })
  }
  // Commit the order but lose the response, then refresh before any manual retry.
  let committed
  await buyer.route(
    '**/api/v1/orders',
    async (route) => {
      const response = await route.fetch()
      committed = await response.json()
      await route.fulfill({
        response,
        status: 503,
        json: { code: 'UNAVAILABLE', message: 'Koneksi terputus.' },
      })
    },
    { times: 1 },
  )
  await buyer.getByRole('button', { name: 'Buat pesanan' }).click()
  await buyer.getByText(/Hasil pesanan belum pasti/).waitFor()
  assert.equal(await buyer.evaluate(() => JSON.parse(localStorage.getItem('bara-cart-v1')).length), 1)
  assert.doesNotMatch(
    await buyer.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    /Wayan|081234567890|Jalan Raya/,
  )
  await buyer.reload()
  await buyer.waitForURL('**/pesanan/' + committed.id)
  await buyer.getByRole('heading', { name: 'Menunggu pembayaran' }).waitFor()
  assert.equal(await db.order.count(), 1)
  assert.equal(await buyer.evaluate(() => sessionStorage.getItem('bara-receipt')), null)
  assert.equal(await buyer.evaluate(() => JSON.parse(localStorage.getItem('bara-cart-v1')).length), 0)
  await buyer.reload()
  await buyer.getByText(committed.number, { exact: true }).waitFor()
  await buyer.getByRole('button', { name: 'Buat tautan baca' }).click()
  const link = buyer.getByLabel('Tautan sekali pakai')
  await link.waitFor()
  for (const width of [360, 768, 1024, 1440, 1920]) {
    await buyer.setViewportSize({ width, height: 820 })
    assert.ok(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.BARA_CAPTURES)
      await buyer.screenshot({
        path: process.env.BARA_CAPTURES + '/receipt' + width + '.png',
        fullPage: true,
      })
  }
  const reader = await browser.newPage({ viewport: { width: 360, height: 820 }, reducedMotion: 'reduce' })
  reader.setDefaultTimeout(9000)
  reader.on('pageerror', (error) => errors.push(error.message))
  const href = await link.inputValue()
  await reader.route('**/api/v1/catalog', (route) =>
    route.fulfill({
      status: 503,
      headers: {
        'Access-Control-Allow-Origin': config.shopOrigin,
        'Access-Control-Allow-Credentials': 'true',
      },
      json: { message: 'Menu belum tersedia.' },
    }),
  )
  await reader.goto(href)
  await reader.waitForURL('**/pesanan/' + committed.id)
  assert.equal(new URL(reader.url()).hash, '')
  await reader.getByText('Hanya baca', { exact: true }).waitFor()
  assert.doesNotMatch(
    await reader.locator('main').innerText(),
    /Wayan|Jalan Raya|Batalkan pesanan|Buat tautan|Lanjutkan pembayaran/,
  )
  assert.ok(
    !(await reader.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).includes(
      href.split('=')[1],
    ),
  )
  await reader.close()
  await buyer.getByRole('button', { name: 'Batalkan pesanan' }).click()
  await buyer.getByRole('button', { name: 'Ya, batalkan' }).press('Enter')
  await buyer.getByRole('heading', { name: 'Pesanan dibatalkan' }).waitFor()
  await buyer.setViewportSize({ width: 360, height: 820 })
  await buyer.getByRole('link', { name: 'Semua pesanan' }).click()
  await buyer.getByRole('link', { name: new RegExp(committed.number) }).waitFor()
  await buyer.locator('main article').waitFor({ state: 'detached' })
  if (process.env.BARA_CAPTURES)
    await buyer.screenshot({ path: process.env.BARA_CAPTURES + '/history360.png', fullPage: true })
  await buyer.goto(config.shopOrigin + '/menu/margherita')
  await buyer.locator('[data-add]').click()
  await page.locator('[name=active]').uncheck()
  const save = page.waitForResponse(
    (response) =>
      response.url().endsWith('/staff/products/margherita') && response.request().method() === 'PATCH',
  )
  await button('Simpan Margherita Bedugul')
  assert.equal((await save).status(), 200)
  await buyer.goto(config.shopOrigin + '/menu/margherita')
  await buyer.locator('[data-add]:disabled').waitFor()
  await buyer.locator('[data-cart]').click()
  await buyer.getByText(/Habis · Hapus/).waitFor()
  assert.equal(await buyer.getByRole('button', { name: 'Checkout' }).isDisabled(), true)
  await buyer.locator('[data-remove]').click()
  await buyer.route(
    '**/api/v1/catalog',
    (route) =>
      route.fulfill({
        status: 503,
        headers: {
          'Access-Control-Allow-Origin': config.shopOrigin,
          'Access-Control-Allow-Credentials': 'true',
        },
        json: { message: 'Coba lagi.' },
      }),
    { times: 1 },
  )
  await buyer.goto(config.shopOrigin + '/racik')
  await buyer.getByText('Menu belum tersedia.').waitFor()
  assert.equal(await buyer.locator('[data-recipe]').count(), 0)
  await buyer.getByRole('button', { name: 'Coba lagi' }).click()
  await buyer.locator('[name=cheese]').last().check()
  await buyer.locator('[value=basil]').check()
  await buyer.locator('[value=salami]').check()
  await buyer.locator('[data-recipe]').click()
  await buyer.getByRole('button', { name: 'Checkout' }).click()
  await buyer.locator('[name=name]').fill('Made')
  await buyer.locator('[name=phone]').fill('081234567890')
  await next.click()
  await buyer.locator('[name=delivery]').last().check()
  await buyer.locator('[name=time]').selectOption('ASAP')
  await next.click()
  await buyer.getByText(/Berlaku sampai/).waitFor()
  assert.match(await total.innerText(), /107[.]000/)
  await buyer.waitForLoadState('networkidle')
  await setCanggu(false)
  const refresh = buyer.waitForResponse((response) => response.url().endsWith('/api/v1/store'))
  await buyer.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
  assert.equal(
    (await (await refresh).json()).zones.some((z) => z.code === 'canggu'),
    false,
  )
  await buyer.waitForLoadState('networkidle')
  assert.equal(await total.count(), 1, 'Pickup should ignore changes to a delivery zone')
  await setCanggu(true)
  await buyer.locator('[data-cart]').click()
  await buyer.locator('dialog .stepper button').last().click()
  await buyer.keyboard.press('Escape')
  await buyer.locator('[name=time]').waitFor()
  assert.equal(await total.count(), 0)
  await buyer.locator('[name=time]').selectOption('ASAP')
  await next.click()
  await buyer.getByText(/Berlaku sampai/).waitFor()
  const submitted = Promise.withResolvers()
  const release = Promise.withResolvers()
  await buyer.route(
    '**/api/v1/orders',
    async (route) => {
      const response = await route.fetch()
      submitted.resolve(response.status())
      await release.promise
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await next.click()
  const timeout = setTimeout(() => submitted.reject(new Error('Missing order response')), 9000)
  assert.equal(await submitted.promise, 201)
  clearTimeout(timeout)
  const shopping = await buyer.context().newPage()
  shopping.setDefaultTimeout(9000)
  try {
    await shopping.goto(config.shopOrigin + '/racik')
    await shopping.locator('[data-recipe]').click()
    await shopping.locator('dialog [data-remove]').nth(1).waitFor()
  } finally {
    release.resolve()
  }
  await buyer.bringToFront()
  await buyer.waitForURL('**/pesanan/*')
  await buyer.getByRole('heading', { name: 'Menunggu pembayaran' }).waitFor()
  assert.match(await buyer.locator('main').innerText(), /Keju ganda/)
  assert.match(await buyer.locator('main').innerText(), /214[.]000/)
  assert.equal(await db.order.count(), 2)
  await shopping.reload()
  const remaining = await shopping.evaluate(() => JSON.parse(localStorage.getItem('bara-cart-v1')))
  assert.equal(
    remaining.length,
    1,
    'A different tab added a pizza that was never part of the confirmed order',
  )
  assert.equal(remaining[0].qty, 1)
  assert.deepEqual(remaining[0].recipe.toppings, [])
  await shopping.close()
  let receipt = buyer.url()
  // Trap the entire host. No requests are sent outside this browser test.
  let snapVisits = 0
  await buyer.route('https://app.sandbox.midtrans.com/**', async (route) => {
    assert.equal(route.request().url(), redirectUrl)
    snapVisits++
    await route.fulfill({
      status: 302,
      headers: { location: receipt + '?transaction_status=settlement&status_code=200' },
    })
  })
  await buyer.getByRole('button', { name: 'Lanjutkan pembayaran' }).press('Enter')
  await buyer.waitForURL('**/pesanan/*?transaction_status=*')
  await buyer.getByRole('heading', { name: 'Menunggu pembayaran' }).waitFor()
  assert.equal(snapVisits, 1)
  assert.doesNotMatch(
    await buyer.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    /midtrans|vtweb|redirection/i,
  )
  await settle()
  await buyer.reload()
  await buyer.getByRole('heading', { name: 'Pembayaran diterima' }).waitFor()
  assert.equal(await buyer.getByRole('button', { name: 'Lanjutkan pembayaran' }).count(), 0)
  assert.equal(await buyer.getByRole('button', { name: 'Batalkan pesanan' }).count(), 0)
  assert.ok(await buyer.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.BARA_CAPTURES)
    await buyer.screenshot({ path: process.env.BARA_CAPTURES + '/paid360.png', fullPage: true })
  await page.bringToFront()
  await visit('/pembayaran')
  await page.getByText(/Batalkan dan ajukan pengembalian/).click()
  await page.getByLabel('Kembalikan seluruh pembayaran').check()
  await button('Ajukan pengembalian')
  await page.getByText('Menunggu persetujuan pemilik', { exact: true }).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.BARA_CAPTURES)
    await page.locator('.finance').screenshot({ path: process.env.BARA_CAPTURES + '/refund360.png' })
  await buyer.bringToFront()
  await buyer.reload()
  await buyer.getByRole('heading', { name: 'Dana sedang dikembalikan' }).waitFor()
  await Promise.all([page.goto('about:blank'), buyer.goto('about:blank')])
  await restart()
  await page.goto(config.staffOrigin + '/staf')
  await heading('Ringkasan')
  const admin = client(base, config.staffOrigin)
  const cookie = (await ctx.cookies(base)).find((c) => c.name === '__Host-bara-staff')
  admin.state.cookie = cookie.name + '=' + cookie.value
  await admin.begin()
  await admin.call('POST', '/staff/reauthentications', { password, code: code(invitation.secret, 1) }, 200)
  const cook = 'oven@example.org'
  await admin.call('POST', '/staff/users', { email: cook, role: 'KITCHEN' }, 201)
  const ticket = letter(config.mailDir, cook, 'invite')
  const oven = await browser.newPage({ reducedMotion: 'reduce' })
  oven.setDefaultTimeout(8000)
  oven.on('pageerror', (error) => errors.push(error.message))
  oven.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await oven.goto(ticket.url)
  await oven.locator('[name=password]').fill(password)
  await oven.locator('[name=code]').fill(code(await oven.locator('.enrollment code').innerText()))
  await oven.getByRole('button', { name: 'Aktifkan', exact: true }).click()
  await oven.getByText('Belum ada tiket dapur.').waitFor()
  await oven.getByText('Terhubung langsung').waitFor()
  await visit('/pesanan')
  await operationsBrowser({
    oven,
    buyer,
    page,
    config,
    settle,
    next,
    setReturnUrl: (url) => {
      receipt = url
    },
  })
  await oven.close()
  assert.equal(snapVisits, 2)
  await manageMenu({ page, buyer, config, visit })
  await buyers.close()
  await page.bringToFront()
  const second = await ctx.newPage()
  await second.goto(config.staffOrigin + '/staf')
  await second.getByRole('heading', { name: 'Ringkasan', exact: true }).waitFor()
  // Revoke after both tabs have actually loaded their protected resources.
  await second.getByRole('button', { name: 'Jeda layanan' }).waitFor()
  await second.goto(config.staffOrigin + '/staf/tim')
  await second.locator('.access-list summary').filter({ hasText: owner }).waitFor()
  await db.session.updateMany({ where: { staff: true }, data: { revokedAt: new Date() } })
  await Promise.all(
    [page, second].map(async (tab) => {
      await tab.bringToFront()
      await tab.getByRole('heading', { name: 'Masuk staf' }).waitFor()
    }),
  )
  await delayedStaffCheck(await ctx.newPage(), config.staffOrigin)
  assert.deepEqual(errors, [])
  assert.equal(
    await page.evaluate(() => Object.keys(localStorage).some((k) => /session|token|password/i.test(k))),
    false,
  )
}

// The owner adds a pizza with a photo, a customer sees it, then the owner removes it.
async function manageMenu({ page, buyer, config, visit }) {
  await page.bringToFront()
  await page.setViewportSize({ width: 1440, height: 900 })
  await visit('/menu')
  await page.getByRole('link', { name: 'Tambah pizza' }).click()
  const fields = { name: 'Jamur Kintamani', ingredients: 'Jamur, mozzarella, bawang putih', 'price-28': '95000', 'price-33': '120000' }
  for (const [name, value] of Object.entries(fields)) await page.locator('[name="' + name + '"]').fill(value)
  await page.getByLabel('Vegetarian').check()
  const save = page.getByRole('button', { name: 'Tambah ke menu' })
  await save.click()
  await page.getByText('Tambahkan foto pizza dulu.').waitFor()
  const upload = (buffer, mimeType) =>
    page.locator('[name=photo]').setInputFiles({ name: 'pizza', mimeType, buffer })
  await upload(Buffer.from('%PDF'), 'application/pdf')
  await page.getByText('Gunakan foto JPG, PNG atau WebP.').waitFor()
  await upload(readFileSync(new URL('../public/img/pizza-pedas.webp', import.meta.url)), 'image/webp')
  await page.getByText('Ganti foto', { exact: true }).waitFor()
  await save.click()
  await page.getByText('Jamur Kintamani masuk menu.').waitFor()
  await buyer.bringToFront()
  await buyer.goto(config.shopOrigin + '/menu/jamur-kintamani')
  await buyer.getByRole('heading', { name: 'Jamur Kintamani' }).waitFor()
  await buyer.waitForFunction(() => document.querySelector('.detail-layout > img')?.naturalWidth > 500)
  await buyer.locator('[data-add]').click()
  await buyer.locator('dialog .amount').getByText(/95[.]000/).waitFor()
  await buyer.goto(config.shopOrigin + '/')
  await buyer.getByRole('button', { name: 'Jamur Kintamani', exact: true }).waitFor()
  await page.bringToFront()
  for (const path of ['', '/pesanan', '/menu', '/menu/baru', '/menu/jamur-kintamani', '/jadwal', '/area', '/pembayaran', '/laporan', '/tim']) {
    await visit(path)
    await page.locator('.dash h1').waitFor()
    for (const [width, height] of [[320, 568], [768, 1024], [1100, 700], [3840, 2160]]) {
      await page.setViewportSize({ width, height })
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(wide <= 0, 'staff' + path + ' at ' + width)
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await visit('/menu/jamur-kintamani')
  await page.getByRole('button', { name: 'Hapus Jamur Kintamani' }).click()
  await page.getByRole('button', { name: 'Ya, hapus' }).click()
  await page.getByText('Jamur Kintamani dihapus dari menu.').waitFor()
  await buyer.bringToFront()
  await buyer.goto(config.shopOrigin + '/menu/jamur-kintamani')
  await buyer.locator('main h1').waitFor()
  assert.equal(await buyer.getByRole('heading', { name: 'Jamur Kintamani' }).count(), 0)
}

// A slow connection must not leave an old staff role visible indefinitely.
export async function delayedStaffCheck(page, origin) {
  let calls = 0
  await page.route('**/api/v1/staff/session', async (route) => {
    const loggedIn = ++calls === 1
    if (!loggedIn) await new Promise((resolve) => setTimeout(resolve, 5600))
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' },
      json: {
        actor: { role: loggedIn ? 'CASHIER' : 'ANONYMOUS' },
        csrfToken: loggedIn ? 'test-only-session' : 'replacement',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      },
    })
  })
  await page.route('**/api/v1/staff/events', (route) =>
    route.fulfill({
      contentType: 'text/event-stream',
      body: ': test\n\n',
      headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' },
    }),
  )
  await page.route('**/api/v1/staff/orders*', (route) =>
    route.fulfill({
      headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' },
      json: { items: [], nextCursor: null },
    }),
  )
  await page.goto(origin + '/staf')
  await page.getByRole('heading', { name: 'Antrean pesanan' }).waitFor({ timeout: 5000 })
  await page.getByRole('heading', { name: 'Masuk staf' }).waitFor({ timeout: 13000 })
}
