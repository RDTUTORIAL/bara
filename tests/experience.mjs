import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const base = process.env.BARA_URL || 'http://127.0.0.1:5183'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const errors = []
const captures = process.env.BARA_CAPTURES
async function snapshot(page, key) {
  if (captures)
    await page.screenshot({ path: captures + '/' + page.viewportSize().width + '-' + key + '.jpg' })
}
async function audit(page, label) {
  if (!(await page.evaluate(() => !!window.axe)))
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })
    ).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
  )
  if (violations.length) errors.push({ label, violations })
}
async function open(width, height) {
  const mobile = width < 600
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(base)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(550)
  return page
}
async function stage(page, selector, fraction, ms = 310) {
  await page.evaluate(
    ([selector, fraction]) => {
      const section = document.querySelector(selector)
      const y = section.getBoundingClientRect().top + scrollY
      scrollTo({ top: y + (section.offsetHeight - innerHeight) * fraction, behavior: 'instant' })
    },
    [selector, fraction],
  )
  await page.waitForTimeout(ms)
}
async function checkWidth(page) {
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    page.viewportSize().width,
    'Horizontal overflow at ' + page.url(),
  )
}
try {
  const help = await open(360, 800)
  await help.emulateMedia({ reducedMotion: 'reduce' })
  const faq = help.getByRole('region', { name: /sering ditanya/i })
  assert.ok(await faq.count(), 'Ordering help is available on the homepage')
  await help.locator('footer').getByRole('link', { name: 'FAQ' }).tap()
  await help.waitForURL('**/#faq')
  const delivery = faq.locator('summary').filter({ hasText: /area/i })
  await delivery.press('Enter')
  assert.ok(await faq.getByText(/Munggu/).isVisible())
  await checkWidth(help)
  await delivery.press('Space')
  assert.ok(await faq.getByText(/Munggu/).isHidden())
  await faq.locator('summary').filter({ hasText: /racik/i }).tap()
  await faq.getByRole('link', { name: /racik/i }).tap()
  await help.waitForURL('**/racik')
  for (const [path, heading] of [
    ['/checkout', /belum ada pizza/i],
    ['/pesanan/BR-LAMA', /bukti pesanan/i],
  ]) {
    await help.goto(base + path)
    await help.getByRole('heading', { level: 1, name: heading }).waitFor()
    await checkWidth(help)
    await help.getByRole('link', { name: 'Lihat menu', exact: true }).tap()
    await help.waitForURL('**/#menu')
    await help.locator('.menu-panel:focus').waitFor()
    const options = await help.getByRole('group', { name: 'Saring pizza' }).boundingBox()
    assert.ok(options.y > 0 && options.y < 800, 'Menu choices in view after recovery')
  }
  await help.close()
  for (const [w, h] of [
    [360, 800],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    const page = await open(w, h)
    await checkWidth(page)
    const clock = await page.locator('.oven-time').boundingBox()
    assert.ok(clock.x >= 0 && clock.x + clock.width <= w, 'Clock clipped at ' + w)
    await snapshot(page, 'home')
    assert.ok(
      await page.locator('[data-order]').evaluate((e) => {
        const r = e.getBoundingClientRect()
        return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }),
      'Hero ordering target blocked at ' + w,
    )
    if (w === 1440 || w === 360) {
      await audit(page, 'home-' + w)
      await stage(page, '#menu', 0, 900)
      if (w === 1440) {
        await page.locator('.menu-row a').first().hover()
        await page.waitForTimeout(350)
        assert.equal(
          await page
            .locator('.menu-preview')
            .first()
            .evaluate((e) => getComputedStyle(e).opacity),
          '1',
        )
      }
      await snapshot(page, 'menu')
      if (w === 1440) {
        await page.locator('header nav a').nth(1).click()
        await page.waitForTimeout(1700)
        assert.ok(await page.locator('.board').evaluate((e) => Number(getComputedStyle(e).opacity) > 0.95))
      }
      await page.mouse.move(0, 0)
      for (const sequence of [
        [0.12, 0.2, 0.287, 0.366, 0.449, 0.526, 0.631, 0.98],
        [0.98, 0.631, 0.526, 0.449, 0.366, 0.287, 0.2, 0.12],
      ]) {
        for (const [i, v] of sequence.entries()) {
          await stage(page, '#cara', v, 400)
          assert.equal(
            await page.locator('.steps [aria-current]').locator('small').innerText(),
            '0' + (sequence[0] < 0.5 ? i + 1 : 8 - i),
          )
          await snapshot(page, 'step' + v)
        }
      }
      // The line must meet the active marker as the scene changes, in either direction.
      for (const v of [0.294, 0.366, 0.534, 0.732, 0.454]) {
        await stage(page, '#cara', v)
        const marker = await page.locator('.steps [aria-current]').boundingBox()
        const line = await page.locator('.measure i').boundingBox()
        const delta = line.x + line.width - (marker.x + marker.width / 2)
        assert.ok(Math.abs(delta) < 3, `Progress off by ${delta}px at ${v}`)
      }
      await stage(page, '#cara', 0.995)
      const slices = page.locator('.baked .piece')
      assert.equal(await slices.count(), 8)
      const lifted = await slices.evaluateAll(
        (parts) =>
          parts.filter((part) => {
            const a = part.getBoundingClientRect()
            const b = part.parentElement.getBoundingClientRect()
            return (
              Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) >
              b.width / 8
            )
          }).length,
      )
      assert.equal(lifted, 1, 'Only one slice is lifted off the board')
      await stage(page, '.packing', 0.3, 600)
      assert.equal(await page.locator('.unpacked').evaluate((e) => getComputedStyle(e).opacity), '1')
      const seated = await page.locator('.packed-pizza .piece').evaluateAll((parts) =>
        parts.map((part) => {
          const a = part.getBoundingClientRect()
          const b = part.parentElement.getBoundingClientRect()
          const angle = Math.atan2(a.y - b.y, a.x - b.x)
          return (Math.round((angle * 4) / Math.PI) + 8) % 8
        }),
      )
      assert.deepEqual(seated.sort(), [0, 1, 2, 3, 4, 5, 6, 7], 'One wedge in each sector of the tray')
      await snapshot(page, 'slices')
      await stage(page, '.packing', 0.75)
      assert.equal(await page.locator('.seal-print').evaluate((e) => getComputedStyle(e).opacity), '1')
      await snapshot(page, 'box')
      await stage(page, '#bahan', 0.45, 1100)
      // Check the ground point, independently of the offsets of the touch controls.
      const island = await page.locator('.island > img').boundingBox()
      for (const [id, x, y] of [
        ['tomato', 0.576, 0.323],
        ['basil', 0.581, 0.388],
        ['chili', 0.551, 0.565],
        ['shallot', 0.692, 0.297],
        ['lime', 0.692, 0.297],
        ['salt', 0.779, 0.611],
        ['oil', 0.89, 0.494],
        ['honey', 0.133, 0.286],
      ]) {
        const point = await page.locator(`[data-pin=${id}]`).locator('..').boundingBox()
        assert.ok(Math.abs(point.x - island.x - island.width * x) < 2, id + ' longitude')
        assert.ok(Math.abs(point.y - island.y - island.height * y) < 2, id + ' latitude')
      }
      const pin = page.locator('[data-pin=honey]'),
        list = page.locator('[data-origin=basil]')
      if (w === 1440) await pin.hover()
      else await pin.tap()
      assert.equal(await page.locator('[data-origin=honey]').getAttribute('aria-pressed'), 'true')
      if (w === 1440) await list.hover()
      else await list.tap()
      assert.equal(await page.locator('[data-pin=basil]').getAttribute('aria-pressed'), 'true')
      if (w === 1440) {
        const offset = await page.locator('.origin-trail path').evaluate((path) => {
          const from = path.getPointAtLength(0).matrixTransform(path.getScreenCTM())
          const photo = document.querySelector('[data-origin=basil] img').getBoundingClientRect()
          return from.y - (photo.top + photo.bottom) / 2
        })
        assert.ok(Math.abs(offset) < 2, 'Trail must start level with the selected ingredient')
      }
      await page.waitForTimeout(480)
      await snapshot(page, 'map')
      await page.locator('#faq').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      const question = page.locator('#faq summary').filter({ hasText: /area/i })
      const bounds = await question.boundingBox()
      if (w === 1440) {
        await page.mouse.click(bounds.x + bounds.width - 14, bounds.y + bounds.height / 2)
      } else await question.tap()
      assert.ok(
        await page
          .locator('#faq')
          .getByText(/Munggu/)
          .isVisible(),
        'The full row must open the answer',
      )
      await snapshot(page, 'faq')
      await question.press('Enter')
      await stage(page, '#lokasi', 0, 800)
      const map = page.getByRole('link', { name: /peta Canggu/i })
      assert.ok(await map.isVisible())
      assert.match(await map.getAttribute('href'), /Canggu/i)
      assert.ok(await map.locator('img').evaluate((img) => img.complete && img.naturalWidth > 0))
      await snapshot(page, 'visit')
      await stage(page, '#lokasi', 1, 1400)
      assert.ok((await page.locator('footer').boundingBox()).height > 300)
      await snapshot(page, 'footer')
    } else {
      await stage(page, '#cara', 0.45, 1100)
      await snapshot(page, 'lesson')
      const rect = await page.locator('.lesson').boundingBox()
      assert.ok(rect.y >= 0 && rect.y + rect.height <= h, 'Clipped lesson at ' + w)
      await stage(page, '#bahan', 0.5, 1200)
      await snapshot(page, 'map')
    }
    await page.close()
    console.log(w + 'px, layout and controls OK')
  }
  const landscape = await open(568, 320)
  await stage(landscape, '#lokasi', 0, 1000)
  const credits = await landscape.locator('.visit .map-credits').boundingBox()
  assert.ok(credits.y + credits.height <= 320, 'Map and credits fit in compact landscape')
  await landscape.close()
  const mobile = await open(390, 844)
  const cdp = await mobile.context().newCDPSession(mobile)
  for (const [type, x] of [
    ['touchStart', 280],
    ['touchMove', 210],
    ['touchMove', 90],
    ['touchEnd', 0],
  ]) {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 415 }] : [] })
  }
  await mobile.waitForTimeout(900)
  assert.equal(await mobile.locator('[data-name]').innerText(), 'Matah')
  await mobile.locator('[data-order]').tap()
  await mobile.locator('dialog[open]').waitFor()
  await mobile.waitForTimeout(650)
  await snapshot(mobile, 'cart')
  await audit(mobile, 'drawer')
  for (let i = 0; i < 8; i++) {
    await mobile.keyboard.press('Tab')
    assert.ok(
      await mobile.evaluate(
        () =>
          document.activeElement === document.body ||
          document.querySelector('dialog').contains(document.activeElement),
      ),
    )
  }
  await mobile.getByRole('button', { name: 'Checkout' }).tap()
  await mobile.waitForURL('**/checkout')
  await mobile.waitForTimeout(1050)
  await checkWidth(mobile)
  await audit(mobile, 'checkout')
  await snapshot(mobile, 'checkout')
  await mobile.locator('[name=name]').fill('Pelanggan Demo')
  await mobile.locator('[name=phone]').fill('081234567890')
  const next = () => mobile.locator('form [type=submit]').tap()
  await next()
  await mobile.locator('[name=address]').fill('Jalan Contoh Nomor 7')
  await mobile.locator('[name=time]').selectOption('Segera')
  await snapshot(mobile, 'address')
  await next()
  await mobile.getByText('Bayar di tempat', { exact: true }).first().tap()
  await next()
  await mobile.waitForURL('**/pesanan/*')
  await mobile.waitForTimeout(900)
  await mobile.locator('summary').tap()
  await checkWidth(mobile)
  await snapshot(mobile, 'receipt')
  assert.match(await mobile.locator('main').innerText(), /120\.000/)
  await audit(mobile, 'receipt')
  assert.ok(
    !(await mobile.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes('Jalan Contoh'))),
  )
  await mobile.goto(base + '/menu/bianca')
  await mobile.waitForTimeout(1000)
  await checkWidth(mobile)
  await audit(mobile, 'detail')
  await snapshot(mobile, 'detail')
  await mobile.goto(base + '/menu/no-such-pizza')
  await mobile.getByText('Halaman ini tak ketemu.').waitFor()
  await checkWidth(mobile)
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('Mobile swipe, cart, delivery, confirmation, detail, 404 and axe checks OK')
} finally {
  await browser.close()
}
