// Observe only public controls. No source export, account, or order submission.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const reference = process.argv[2] === 'reference'
const controlsOnly = process.argv[4] === 'controls'
const url = reference
  ? 'https://jiro.build/preview/template/food-drink/pizzeria-landing-page-pala'
  : (process.env.BARA_URL ?? 'http://localhost:4173')
const root = reference ? 'docs/reference' : 'docs/build'
for (const sub of ['frames', 'video']) await mkdir(root + '/' + sub, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  for (const mobile of [false, true]) {
    const name = mobile ? 'mobile' : 'desktop'
    if (process.argv[3] && name !== process.argv[3]) continue
    const fileBase = name + (controlsOnly ? '-controls' : '')
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
    const context = await browser.newContext({
      viewport,
      hasTouch: mobile,
      isMobile: mobile,
      recordVideo: { dir: root + '/video', size: viewport },
    })
    const page = await context.newPage()
    const video = page.video()
    const data = { viewport, errors: [], events: [], frames: [], steps: [] }
    page.on('pageerror', (e) => data.errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') data.errors.push(msg.text().slice(0, 160))
    })
    const delay = (ms) => page.waitForTimeout(ms)
    const shot = async (key) => {
      const file = fileBase + '-' + key + '.png'
      await page.screenshot({ path: root + '/frames/' + file, timeout: 8000 })
      data.frames.push([file, await page.evaluate(() => scrollY), Date.now() - started])
    }
    const started = Date.now()
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
      await page.evaluate(() => document.fonts.ready)
      await delay(1300)
      data.layout = await page.evaluate(() => {
        const nodes = [...document.body.querySelectorAll('*')]
        const sections = [...document.querySelectorAll('section,footer')]
        const sticky = nodes.filter((e) => getComputedStyle(e).position === 'sticky')
        const bounds = (e) => ({
          id: e.id || e.tagName,
          y: Math.round(e.getBoundingClientRect().top + scrollY),
          height: e.offsetHeight,
        })
        const timings = (els) =>
          Array.from(
            new Set(
              els
                .flatMap((e) => {
                  const s = getComputedStyle(e)
                  return [
                    s.transitionDuration === '0s'
                      ? null
                      : 'transition ' +
                        s.transitionDuration +
                        ' ' +
                        s.transitionTimingFunction +
                        ' ' +
                        s.transitionDelay,
                    s.animationName === 'none'
                      ? null
                      : 'animation ' + s.animationDuration + ' ' + s.animationTimingFunction,
                  ]
                })
                .filter(Boolean),
            ),
          ).slice(0, 20)
        return {
          height: document.documentElement.scrollHeight,
          max: document.documentElement.scrollHeight - innerHeight,
          sections: sections.map((e) => ({ ...bounds(e), timings: timings([...e.querySelectorAll('*')]) })),
          sticky: sticky.map((e) => ({
            ...bounds(e),
            owner: e.closest('section')?.id,
            parent: bounds(e.parentElement),
            travel: e.parentElement.offsetHeight - e.offsetHeight,
          })),
        }
      })
      console.log(name, data.layout.height, data.layout.sticky)
      const loc = (ref, own) =>
        page
          .locator(reference ? ref : own)
          .filter({ visible: true })
          .last()
      const act = async (key, el, action = 'click', wait = 950) => {
        if (typeof el !== 'string' && !(await el.count())) {
          data.events.push([key, 'absent'])
          return
        }
        try {
          await shot(key + '-before')
          if (typeof el === 'string') await page.keyboard.press(el)
          else if (action === 'hover') await el.hover({ timeout: 1600 })
          else await el[mobile ? 'tap' : 'click']({ timeout: 2100 })
          await delay(160)
          await shot(key + '-during')
          await delay(wait)
          await shot(key + '-after')
          data.events.push([
            key,
            await page.evaluate(() => [
              scrollY,
              document.querySelector('h1')?.innerText.slice(0, 32),
              document.querySelector('[aria-current=step]')?.ariaLabel,
            ]),
          ])
        } catch (e) {
          data.events.push([key, e.message.split('\n')[0]])
        }
      }
      await shot('00')
      await page.evaluate(() => {
        const hero = document.querySelector('section')
        const nodes = [...hero.querySelectorAll('img,h1,h1 *,button,div')].filter(
          (e) => e.clientWidth > 35 && e.clientWidth < innerWidth,
        )
        const start = performance.now()
        window.samples = []
        window.dimensions = nodes.map((e) => [e.tagName, e.clientWidth, e.clientHeight])
        const sample = () => {
          const time = Math.round(performance.now() - start)
          window.samples.push([
            time,
            ...nodes.map((e) => {
              const s = getComputedStyle(e)
              return s.transform + ' ' + s.opacity
            }),
          ])
          if (time < 3000) requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      const next = loc('button[aria-label^="Next pizza"]', '[data-next]')
      const cart = loc('button[aria-label^="Your order"]', '[data-cart]')
      const close = loc('button[aria-label^="Close your order"]', '[data-close-cart]')
      const more = loc('button[aria-label^="One more"]', 'dialog [data-more]')
      const less = loc('button[aria-label^="One less"]', 'dialog [data-less]')
      const order = loc('#top button:has-text("Order a")', '[data-order]')
      await act('next', next)
      data.dimensions = await page.evaluate(() => window.dimensions)
      data.samples = await page.evaluate(() => window.samples)
      await act('prev', loc('button[aria-label^="Previous pizza"]', '[data-prev]'))
      await act('thumbnail', reference ? page.locator('#top button:not([aria-label])').nth(2) : next)
      await act('keyRight', 'ArrowRight')
      await act('keyLeft', 'ArrowLeft')
      if (!mobile) await act('hover', order, 'hover', 450)
      await act('order', order, 'click', 1300)
      if (!(await close.count())) await act('cart', cart)
      await act('qtyPlus', more, 'click', 400)
      await act('qtyMinus', less, 'click', 400)
      await act('remove', reference ? less : loc('', 'dialog [data-remove]'), 'click', 500)
      await act('close', close)
      if ((await cart.count()) && (await page.evaluate(() => scrollY < 100))) {
        await act('reopen', cart, 'click', 550)
        await act('dismiss', close, 'click', 500)
      }
      if (controlsOnly) {
        if (mobile) {
          await act('openNav', loc('#top button[aria-label="Open menu"]', ''))
          await act(
            'navMenu',
            page
              .locator('li')
              .filter({ hasText: /^Menu$/ })
              .last(),
          )
        } else await act('navMenu', loc('#top a[href="#menu"]', ''))
        await delay(1200)
        console.log(
          'after nav',
          await page.evaluate(() => [
            scrollY,
            document
              .elementsFromPoint(innerWidth * 0.35, innerHeight * 0.47)
              .slice(0, 5)
              .map((e) => [e.tagName, e.clientWidth, getComputedStyle(e).cursor]),
          ]),
        )
        await shot('dish-before')
        await page.mouse.move(viewport.width * 0.38, viewport.height * 0.44)
        await delay(140)
        await shot('dish-during')
        await delay(600)
        await shot('dish-after')
        await page.mouse.click(viewport.width * 0.38, viewport.height * 0.44)
        await delay(900)
        await shot('dish-click')
        continue
      }
      await page.mouse.move(10, 100)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await delay(800)
      const { max, sticky } = data.layout
      const points = new Map()
      for (let i = 0; i <= 100; i++) {
        const y = Math.round((max * i) / 100)
        if (i % 5 === 0 || (i % 2 === 0 && sticky.some((s) => y >= s.y && y <= s.y + s.travel)))
          points.set(y, String(i).padStart(2, '0'))
      }
      if (process.env.DENSE_FRAMES === '1')
        for (const s of sticky.filter((s) => s.travel > viewport.height / 2)) {
          for (let i = 0; i <= 100; i += 2) {
            const y = Math.round(s.y + (s.travel * i) / 100)
            if (!points.has(y) && y <= max) points.set(y, (s.owner || s.y) + '-' + String(i).padStart(2, '0'))
          }
        }
      const captures = [...points.entries()].sort(([a], [b]) => a - b)
      const sampleStep = async () => {
        const state = await page.evaluate(() => [
          Math.round(scrollY),
          document.querySelector('#method [aria-current=step],#cara [aria-current=step]')?.ariaLabel,
        ])
        if (data.steps.at(-1)?.[1] !== state[1]) data.steps.push(state)
      }
      const walk = async (direction) => {
        let pos = await page.evaluate(() => scrollY)
        const end = direction > 0 ? max : 0
        while (Math.abs(end - pos) > 1) {
          const target = direction > 0 ? Math.min(pos + 120, captures[0]?.[0] ?? max) : Math.max(0, pos - 120)
          if (target !== pos) await page.mouse.wheel(0, target - pos)
          pos = target
          await delay(120)
          if (direction > 0 && captures[0]?.[0] === pos) {
            await delay(420)
            const [, id] = captures.shift()
            await shot(id)
          }
          await sampleStep()
        }
        await delay(750)
        console.log(name, direction, await page.evaluate(() => scrollY), data.steps)
      }
      await walk(1)
      if (!reference) {
        const band = page.locator('.band>div')
        await band.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await delay(900)
        const position = () => band.evaluate((e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).m41)
        const a = await position()
        await delay(260)
        const b = await position()
        await page.mouse.wheel(0, 780)
        await delay(260)
        data.bandTravel = [Math.abs(b - a), Math.abs((await position()) - b)]
      }
      const pin = loc('#pantry button', '[data-pin]')
      const row = reference ? page.locator('#pantry button').first() : page.locator('[data-origin]').nth(1)
      if (await pin.count()) {
        await pin.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await delay(600)
        if (!mobile) await act('pinHover', pin, 'hover')
        await act('pin', pin)
        await act('origin', row, mobile ? 'click' : 'hover')
      }
      await page.mouse.move(15, 150)
      await page.mouse.wheel(0, viewport.height * 3)
      await delay(650)
      await page.mouse.wheel(0, -viewport.height * 2)
      await delay(1250)
      await walk(-1)
      if (!reference && mobile) await act('toggle', page.locator('.hamburger'))
      const menu = loc('#top a[href="#menu"]', 'header nav a[href*="#menu"]')
      if (await menu.count()) await act('menu', menu)
      else if (!reference) await page.evaluate(() => document.querySelector('#menu').scrollIntoView())
      else await act('menu', loc('#top button[aria-label="Open menu"]', ''))
      await delay(1000)
      await act('row', loc('#menu li, #menu a, [role=dialog] li', '.menu-row a'), mobile ? 'click' : 'hover')
    } finally {
      await writeFile(root + '/' + fileBase + '.json', JSON.stringify(data, null, 2))
      await context.close()
      await video.saveAs(root + '/video/' + fileBase + '.webm')
      await video.delete()
      console.log(
        name,
        'saved',
        data.frames.length,
        data.events.filter((x) => typeof x[1] === 'string'),
      )
    }
  }
} finally {
  await browser.close()
}
