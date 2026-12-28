import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const url = process.env.BARA_URL || 'http://127.0.0.1:5183'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const errors = []
async function open(options = {}) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(5000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  return page
}
try {
  const page = await open({ viewport: { width: 1440, height: 900 } })
  const phone = await open({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const checks = await Promise.allSettled([
    (async () => {
      const btn = phone.locator('.steps button').nth(6)
      await btn.click()
      await phone.waitForTimeout(350)
      assert.ok(
        await phone.locator('.oven').evaluate((e) => Number(getComputedStyle(e).opacity) > 0.9),
        'Oven must remain visible when selected',
      )
    })(),
    (async () => {
      assert.ok((await phone.locator('.steps button').first().boundingBox()).width >= 44, 'Step tap width')
    })(),
    (async () => {
      assert.ok(
        await page
          .locator('.menu-panel')
          .first()
          .evaluate((e) => Number(getComputedStyle(e).opacity) === 0),
        'Menu previews start hidden on desktop',
      )
    })(),
  ])
  await phone.close()
  const findings = checks.filter((c) => c.status === 'rejected').map((c) => c.reason.message)
  if (findings.length) console.log(findings)
  await page.locator('h1').waitFor()
  assert.equal(await page.locator('h1').count(), 1)
  for (const name of ['Matah', 'Pedas Tabanan', 'Bianca Kusamba', 'Margherita Bedugul']) {
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(680)
    assert.equal(await page.locator('[data-name]').innerText(), name)
  }
  await page.locator('[data-order]').click()
  await page.locator('dialog[open]').waitFor()
  await page.locator('[data-more]').click()
  assert.match(await page.locator('dialog').innerText(), /185\.000/)
  await page.keyboard.press('Escape')
  await page.reload()
  await page.locator('[data-cart]').click()
  assert.match(await page.locator('dialog').innerText(), /185\.000/)
  await page.locator('[data-remove]').click()
  await page.getByText('Lihat menu', { exact: true }).first().waitFor()
  await page.keyboard.press('Escape')
  await page.locator('header nav a').first().click()
  await page.locator('.menu-row a').nth(1).click()
  await page.waitForURL('**/menu/matah')
  await page.getByText('Besar 33 cm').first().click()
  await page.locator('input[type=checkbox]').first().check()
  await page.locator('[data-add]').click()
  await page.locator('dialog[open]').waitFor()
  assert.match(await page.locator('dialog').innerText(), /160\.000/)
  await page.getByRole('button', { name: 'Checkout' }).click()
  await page.waitForURL('**/checkout')
  const submit = () => page.locator('form button[type=submit]').click()
  await submit()
  assert.equal(await page.locator('[aria-invalid=true]').count(), 2)
  await page.locator('[name=name]').fill('Tamu Uji')
  await page.locator('[name=phone]').fill('081234567890')
  await submit()
  await submit()
  assert.equal(await page.locator('[aria-invalid=true]').count(), 2)
  await page.getByText('Ambil sendiri', { exact: true }).first().click()
  await page.locator('[data-cart]').click()
  await page.locator('dialog[open]').waitFor()
  assert.match(await page.locator('dialog').innerText(), /Gratis/)
  await page.keyboard.press('Escape')
  await page.locator('[name=time]').selectOption('Segera')
  await submit()
  await submit()
  assert.ok(await page.getByText('Pilih cara pembayaran.').isVisible())
  await page.getByText('QRIS', { exact: true }).first().click()
  await submit()
  await page.waitForURL('**/pesanan/*')
  assert.match(await page.locator('main').innerText(), /145\.000/)
  assert.ok(
    !(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes('081234567890'))),
  )
  await page.reload()
  await page.locator('[data-stage="3"]').waitFor({ timeout: 16000 })
  console.log('Desktop carousel, persistence, customizations, pickup, validation, status OK')
  assert.deepEqual(findings, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
