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
