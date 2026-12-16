import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const base = process.env.BARA_URL || 'http://127.0.0.1:5173'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const folder = process.env.BARA_CAPTURES || '/tmp/bara-v2/proofs'
await mkdir(folder, { recursive: true })
const findings = []
async function check(page, where) {
  const invalid = await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
  )
  assert.deepEqual(invalid, [], where)
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    page.viewportSize().width,
    where + ' overflow',
  )
  if (!(await page.evaluate(() => !!window.axe)))
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })
    ).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
  )
  if (violations.length) findings.push([where, violations])
  await page.screenshot({ path: folder + '/' + page.viewportSize().width + '-' + where + '.jpg' })
}
try {
  for (const width of [1440, 360]) {
    const phone = width === 360
    const videoDir = process.env.BARA_ORDER_VIDEO
    const viewport = { width, height: phone ? 800 : 900 }
    const page = await browser.newPage({
      recordVideo: videoDir ? { dir: videoDir, size: viewport } : undefined,
      viewport,
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: phone ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => findings.push(e.message))
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) findings.push(m.text().slice(0, 210))
    })
    await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }))
    await page.goto(base)
    await page.evaluate(() => document.fonts.ready)
    if (phone) assert.equal(await page.locator('.rise').count(), 0)
    else {
      await page.locator('.rise').waitFor()
      assert.ok(await page.locator('.rise').evaluate((e) => Number(getComputedStyle(e).opacity) > 0.8))
      await page.locator('.rise').waitFor({ state: 'detached' })
    }
    assert.equal(await page.locator('canvas').count(), 0)
    await page.locator('.oven-time').waitFor()
    const sound = page.locator('.sound')
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    await sound.focus()
    await page.keyboard.press('Space')
    await page.locator('.sound[aria-pressed=true]').waitFor()
    await sound.click()
    await page.keyboard.type('bara')
    await page.locator('.embers').waitFor()
    await page.locator('.embers').waitFor({ state: 'detached' })
    if (phone) await page.locator('.hamburger').click()
    else {
      await page.evaluate(() => scrollTo(0, innerHeight * 0.85))
      await page.waitForSelector('.carousel[inert]')
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight - innerHeight * 2.1))
      await page.locator('.visit .delivery').focus()
      await page.keyboard.press('Tab')
      assert.ok(
        await page
          .getByRole('link', { name: /peta Canggu/i })
          .evaluate((el) => el === document.activeElement),
      )
      await page.keyboard.press('Tab')
      assert.ok(await page.locator('.visit a[href*="openstreetmap.org/copyright"]:focus').count())
      await page.keyboard.press('Tab')
      assert.ok(await page.locator('.visit-stage .jump-menu:focus').count())
      await page.keyboard.press('Enter')
      await page.waitForSelector('footer a:focus')
    }
    await page.locator('header nav a').first().click()
    await page.waitForTimeout(phone ? 350 : 1500)
    await page.keyboard.press('Tab')
    assert.ok(await page.locator('.menu-filters button:focus').count())
    for (const [filter, expected] of [
      ['Pedas', ['Matah', 'Pedas Tabanan']],
      ['Vegetarian', ['Margherita Bedugul', 'Bianca Kusamba']],
      ['Tanpa tomat', ['Matah', 'Bianca Kusamba']],
      ['Semua', null],
    ]) {
      const button = page.getByRole('button', { name: filter, exact: true })
      if (phone) await button.tap()
      else {
        await button.focus()
        await page.keyboard.press('Enter')
      }
      await page.waitForFunction(
        (n) => document.querySelectorAll('.menu-row h3').length === n,
        expected?.length ?? 4,
      )
      const actual = await page.locator('.menu-row h3').allTextContents()
      if (expected) assert.deepEqual(actual, expected)
      else assert.equal(actual.length, 4)
    }
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.menu-row')].every((e) => getComputedStyle(e).opacity === '1'),
    )
    await check(page, 'menu')
    await page.locator('.builder-link').click()
    await page.waitForURL('**/racik')
    await page.waitForTimeout(960)
    await page.keyboard.press('Tab')
    assert.equal(await page.locator('.builder a.back:focus').count(), 1)
    await check(page, 'builder')
    await page.locator('input[name=base]').last().check()
    await page.locator('input[name=cheese]').last().check()
    for (const id of ['salami', 'chili', 'basil', 'chicken']) {
      const input = page.locator('input[value=' + id + ']')
      if (phone) await input.check()
      else {
        await input.focus()
        await page.keyboard.press('Space')
      }
    }
    assert.equal(await page.locator('input[type=checkbox]:disabled').count(), 2)
    await page.waitForTimeout(700)
    assert.match(await page.locator('.build-buy').innerText(), /124\.000/)
    await check(page, 'custom')
    await page.locator('[data-recipe]').click()
    await page.locator('dialog[open]').waitFor()
    await page.waitForTimeout(600)
    assert.match(await page.locator('dialog').innerText(), /Salami sapi/)
    await page.reload()
    await page.locator('[data-cart]').click()
    await page.locator('dialog [name=zone]').selectOption('Seminyak')
    await page.waitForTimeout(500)
    assert.match(await page.locator('dialog').innerText(), /149\.000/)
    await check(page, 'custom-cart')
    await page.getByRole('button', { name: 'Checkout' }).click()
    await page.waitForURL('**/checkout')
    await page.locator('[name=name]').click()
    await page.locator('[name=name]').pressSequentially('bara')
    assert.equal(await page.locator('[name=name]').inputValue(), 'bara')
    assert.equal(await page.locator('.embers').count(), 0)
    await page.locator('[name=phone]').fill('081234567890')
    const submit = () => page.locator('form [type=submit]').click()
    await submit()
    assert.equal(await page.locator('form [name=zone]').inputValue(), 'Seminyak')
    await page.locator('form [name=zone]').selectOption('Munggu')
    await page.locator('[name=address]').fill('Jalan contoh 76')
    await page.locator('[name=time]').selectOption('22.00 – 23.00')
    await check(page, 'delivery')
    await submit()
    await page.getByText('QRIS', { exact: true }).first().click()
    await submit()
    await page.waitForURL('**/pesanan/*')
    await page.reload()
    await page.waitForTimeout(820)
    const message = new URL(await page.locator('a.whatsapp').getAttribute('href')).searchParams.get('text')
    assert.match(message, /147\.000/)
    assert.match(message, /Munggu/)
    assert.doesNotMatch(message, /Jalan contoh|081234567890/)
    await check(page, 'receipt')
    assert.equal(await page.locator('canvas').count(), 0)
    const video = page.video()
    await page.close()
    if (video && videoDir) {
      await video.saveAs(videoDir + '/order-' + width + '.webm')
      await video.delete()
    }
    console.log(width + 'px filtering, custom order, restoration, zones, clock, sound, embers, WA link OK')
  }
  assert.deepEqual(findings, [])
} finally {
  if (findings.length) console.log(JSON.stringify(findings))
  await browser.close()
}
