import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { letter, password } from '../apps/api/test/access.mjs'
import { code } from '../apps/api/test/staff.mjs'
import { firstOwner } from '../apps/api/dist/access/staff.js'

export async function accessBrowser(t, base, db, config) {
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
      if (msg.type() === 'error') errors.push(msg.text())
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
  await fill('code', code(invitation.secret))
  await button('Aktifkan')
  await heading('Pemilik')
  await size(360, 'staff')
  await page.getByText('Jam dan kuota hari ini', { exact: true }).click()
  await fill('hour-17', '3')
  await fill('limit-margherita', '6')
  await fill('limit-racik', '5')
  await button('Simpan jadwal')
  await page.getByText('Jadwal tersimpan.').waitFor()
  await button('Buka layanan')
  await page.getByText('Layanan dibuka.').waitFor()
  await page.getByText('Jam dan kuota hari ini', { exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Margherita Bedugul' }).click()
  await page.locator('[name=margherita-28]').scrollIntoViewIfNeeded()
  await size(360, 'price')
  const buyer = await browser.newPage({ viewport: { width: 360, height: 820 }, reducedMotion: 'reduce' })
  buyer.setDefaultTimeout(9000)
  buyer.on('pageerror', (error) => errors.push(error.message))
  buyer.on('console', (msg) => {
    if (msg.type() === 'error' && !/Failed to load resource: .*status of (409|503) /.test(msg.text()))
      errors.push(msg.text())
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
  await fill('margherita-28', '90000')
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
  await next.click()
  await buyer.getByText(/Total disetujui/).waitFor()
  assert.equal(await buyer.evaluate(() => sessionStorage.getItem('bara-receipt')), null)
  assert.equal(await buyer.evaluate(() => JSON.parse(localStorage.getItem('bara-cart-v1')).length), 1)
  await buyer.reload()
  await buyer.locator('[name=name]').waitFor()
  await page.locator('details[open] [name=active]').uncheck()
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
  await buyer.close()
  await page.bringToFront()
  const second = await ctx.newPage()
  await second.goto(config.staffOrigin + '/staf')
  await second.getByRole('heading', { name: 'Pemilik', exact: true }).waitFor()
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
  await page.goto(origin + '/staf')
  await page.getByRole('heading', { name: 'Kasir' }).waitFor({ timeout: 5000 })
  await page.getByRole('heading', { name: 'Masuk staf' }).waitFor({ timeout: 13000 })
}
