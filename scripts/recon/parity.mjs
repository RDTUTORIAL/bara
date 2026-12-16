// The same public preview and 120px wheel cadence as record.mjs. No source or asset extraction.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

const phase = process.argv[2]
if (!/^(reference|before|[a-f](-first)?|v2)$/.test(phase))
  throw Error('Expected reference, before, a..f, or v2')
const reference = phase === 'reference'
const quick = process.argv.includes('--review')
const folder = 'docs/parity/' + phase
const videos = phase === 'v2' ? 'docs/build/video/v2' : folder
for (const dir of [folder, videos]) await mkdir(dir, { recursive: true })
const server = reference ? null : await preview({ preview: { host: '127.0.0.1', port: 4290 } })
const url = reference
  ? 'https://jiro.build/preview/template/food-drink/pizzeria-landing-page-pala'
  : server.resolvedUrls.local[0]
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
async function record(mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const device = mobile ? 'mobile' : 'desktop'
  const ctx = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    recordVideo: { dir: videos, size: viewport },
  })
  const page = await ctx.newPage(),
    video = page.video()
  // In the separate GPU exercise, emulate a private renderer identifier so SwiftShader can compile the real scenes.
  const gpuCheck = process.argv.includes('--exercise-depth')
  if (gpuCheck)
    await page.addInitScript(() => {
      const get = WebGL2RenderingContext.prototype.getExtension
      WebGL2RenderingContext.prototype.getExtension = function (ext) {
        return ext === 'WEBGL_debug_renderer_info' ? null : get.call(this, ext)
      }
    })
  const data = { viewport, errors: [], warnings: [], events: [], frames: {}, steps: [] }
  const started = Date.now()
  const wait = (ms) => page.waitForTimeout(ms)
  const measure = async () =>
    page.evaluate((ref) => {
      const query = (s) => [...document.querySelectorAll(s)].filter((n) => n.offsetWidth > 0)
      const biggest = (s) => query(s).sort((a, b) => b.offsetWidth - a.offsetWidth)[0]
      const box = (e) => {
        if (!e) return null
        const r = e.getBoundingClientRect(),
          s = getComputedStyle(e)
        const round = (n) => Math.round(n * 10) / 10
        return {
          rect: [r.x, r.y, r.width, r.height].map(round),
          percent: [r.x / innerWidth, r.y / innerHeight, r.width / innerWidth, r.height / innerHeight].map(
            (x) => round(x * 100),
          ),
          type: [s.fontSize, s.lineHeight, s.letterSpacing, s.fontWeight],
          max: s.maxWidth,
        }
      }
      const hero = ref ? '#top' : '.hero'
      const lesson = ref ? '#method' : '#cara'
      const steps = query(lesson + ' button')
      const cta = ref ? query('#top button').at(-1) : query('[data-order]')[0]
      return {
        headline: box(query('h1')[0]),
        pizza: box(ref ? biggest('#top img') : query('.hero-pizza')[0]),
        thumb: box(query(ref ? '#top button[aria-label^="Next pizza"]' : '[data-next]')[0]),
        cta: box(cta),
        header: box(query(ref ? '#top header, #top nav' : 'header .wrap')[0]),
        menu: box(query(hero + ' h2, #menu h2')[0]),
        method: box(query(lesson + ' h2')[0]),
        rail: box(steps[0]?.parentElement),
        step: box(steps[0]),
        caption: box(ref ? biggest('#method p') : query('.lesson-note')[0]),
        board: box(ref ? biggest('#method img') : query('.kitchen')[0]),
        packing: box(query('#order h2,#kotak h2')[0]),
        map: box(query('#pantry h2,#bahan h2')[0]),
        footer: box(query('footer')[0]),
      }
    }, reference)
  const shot = async (key) => {
    if (gpuCheck) {
      const depth = await page.evaluate(() =>
        [...document.querySelectorAll('.depth.ready canvas')].map((c) => [
          c.parentElement.className,
          c.width,
          c.height,
        ]),
      )
      if (depth.length) console.log(key, depth)
    }
    await page.screenshot({ path: folder + '/' + device + '-' + key + '.jpg', quality: 76 })
    data.frames[key] = [Math.round(await page.evaluate(() => scrollY)), Date.now() - started]
  }
  page.on('pageerror', (e) => data.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') data.errors.push(m.text().slice(0, 160))
    if (m.type() === 'warning') data.warnings.push(m.text().slice(0, 160))
  })
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 40000 })
    await page.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {})
    await page.evaluate(() => document.fonts.ready)
    await wait(quick ? 1150 : 1700)
    data.layout = await page.evaluate(() => {
      const pin = [...document.querySelectorAll('body *')].filter(
        (n) => getComputedStyle(n).position === 'sticky' && n.offsetHeight > innerHeight * 0.7,
      )
      const section = [...document.querySelectorAll('section, footer')].map((el) => {
        const r = el.getBoundingClientRect()
        return {
          id: el.id || el.classList[0] || el.tagName,
          y: Math.round(r.top + scrollY),
          height: el.offsetHeight,
          width: el.offsetWidth,
          travel: pin.find((n) => n.parentElement === el) ? el.offsetHeight - innerHeight : 0,
        }
      })
      return { max: document.documentElement.scrollHeight - innerHeight, section }
    })
    data.start = await measure()
    console.log(phase, device, data.layout.max)
    await shot('start')
    const act = async (name, sel, kind = 'click') => {
      const el = page.locator(sel).filter({ visible: true }).last()
      if (!(await el.count())) {
        data.events.push([name, 'absent'])
        return
      }
      try {
        if (kind === 'hover') await el.hover({ timeout: 1900 })
        else await el[mobile ? 'tap' : 'click']({ timeout: 2200 })
        await wait(160)
        await shot(name + '-move')
        await wait(name === 'swap' ? 1000 : name === 'add' ? 970 : 480)
        await shot(name)
        data.events.push([name, 'ok'])
      } catch (e) {
        data.events.push([name, e.message.split('\n')[0]])
      }
    }
    if (!quick || ['c-first', 'c', 'd-first', 'd'].includes(phase)) {
      await page.evaluate(() => {
        const h = document.querySelector('h1'),
          main = [...document.querySelectorAll('section:first-of-type img')]
            .filter((n) => n.closest('#top,.hero'))
            .sort((a, b) => b.clientWidth - a.clientWidth)[0]
        const track = [
          h.firstElementChild,
          h.querySelector('span span'),
          main,
          main?.parentElement,
          main?.parentElement?.parentElement,
        ].filter(Boolean)
        const t = performance.now()
        window.motionLog = []
        function tick() {
          const ms = Math.round(performance.now() - t)
          window.motionLog.push([ms, ...track.map((n) => getComputedStyle(n).transform)])
          if (ms < 1640) requestAnimationFrame(tick)
        }
        tick()
      })
      await act('swap', reference ? '#top button[aria-label^="Next pizza"]' : '[data-next]')
      data.samples = await page.evaluate(() => window.motionLog)
      await act('add', reference ? '#top button:has-text("Order a")' : '[data-order]')
      await act('close', reference ? 'button[aria-label^="Close your order"]' : '[data-close-cart]')
      await page.keyboard.press('ArrowLeft')
      await wait(1050)
    }
    const { section, max } = data.layout
    const method = section.find((s) => s.id === 'method' || s.id === 'cara')
    const packing = section.find((s) => s.id === 'order' || s.id === 'kotak')
    const pantry = section.find((s) => s.id === 'pantry' || s.id === 'bahan')
    const points = new Map()
    if (!quick)
      for (let i = 0; i <= 100; i++) {
        const y = Math.round((i * max) / 100)
        if (
          i % 5 === 0 ||
          (i % 2 === 0 && section.some((s) => s.travel > 0 && y >= s.y && y <= s.y + s.travel))
        )
          points.set(y, String(i).padStart(2, '0'))
      }
    const hero = section[0]
    const goals = {
      menu: hero.travel || section[1]?.y,
      flour: method.y + method.travel * 0.112,
      basil: method.y + method.travel * 0.51,
      oven: method.y + method.travel * 0.63,
      cut: method.y + method.travel * 0.93,
      box: packing.y + packing.travel * 0.28,
      stamp: packing.y + packing.travel * 0.68,
      pantry: pantry.y + (mobile ? 190 : 300),
      lid: max,
    }
    for (const [name, y] of Object.entries(goals)) points.set(Math.round(y), name)
    if (gpuCheck) points.set(Math.round(packing.y + packing.travel * 0.4), 'hinge')
    let at = 0
    const step = async () => {
      const m = await page.evaluate(() => [
        Math.round(scrollY),
        document.querySelector('#method [aria-current=step],#cara [aria-current=step]')?.ariaLabel,
      ])
      if (m[1] !== data.steps.at(-1)?.[1]) data.steps.push(m)
    }
    await page.mouse.move(3, 100)
    for (const [y, id] of [...points].sort(([a], [b]) => a - b)) {
      if (quick) {
        await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y)
        await wait(gpuCheck ? 1200 : 650)
      } else {
        while (at < y) {
          const inc = Math.min(120, y - at)
          await page.mouse.wheel(0, inc)
          at += inc
          await wait(120)
          await step()
        }
        await wait(370)
      }
      if (id === 'lid' || id === 'pantry') await wait(850)
      await shot(id)
      if (['menu', 'basil', 'box', 'pantry', 'lid', 'cut'].includes(id)) data[id] = await measure()
    }
    if (quick && ['e-first', 'e', 'f-first', 'f'].includes(phase)) {
      await page.goto(url + 'racik')
      await page.waitForTimeout(950)
      for (const id of ['salami', 'mushroom', 'basil', 'chicken']) {
        await page.locator('input[value=' + id + ']').check({ timeout: 2500 })
        await wait(350)
      }
      await wait(640)
      await shot('builder')
      await act('custom', '[data-recipe]')
      await wait(520)
    }
    if (!quick) {
      const pin = page.locator(reference ? '#pantry button' : '[data-pin]').first()
      if (await pin.count()) {
        await pin.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await wait(650)
        await act(
          'pin',
          reference ? '#pantry button:first-of-type' : '[data-pin=tomato]',
          mobile ? 'click' : 'hover',
        )
      }
      await page.mouse.move(4, 110)
      await page.mouse.wheel(0, -1100)
      await wait(850)
      at = await page.evaluate(() => scrollY)
      while (at > 0) {
        const inc = Math.min(at, 120)
        await page.mouse.wheel(0, -inc)
        at -= inc
        await wait(120)
        await step()
      }
      await wait(780)
      await shot('return')
      // After the matched reverse pass, use the site's own touch menu.
      // A direct seek can race the last wheel's inertial frames.
      if (mobile && !reference) {
        await page.locator('.hamburger').tap()
        await page.locator('header nav a').first().tap()
        await wait(1500)
      } else {
        await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), goals.menu)
        await wait(740)
      }
      if (!reference) await act('row', '.menu-row:first-of-type a', mobile ? 'click' : 'hover')
      else {
        await page.mouse.move(viewport.width * 0.36, viewport.height * 0.45)
        await wait(630)
        await shot('row')
      }
    }
  } finally {
    await writeFile(folder + '/' + device + '.json', JSON.stringify(data, null, 2))
    await ctx.close()
    await video.saveAs(videos + '/' + device + '.webm')
    await video.delete()
    console.log(device, data.errors, data.warnings.slice(0, 1), data.events)
  }
}
try {
  const which = process.argv[3]
  if (which === 'desktop' || which === 'mobile') await record(which === 'mobile')
  else if (quick) await record(false)
  else await Promise.all([record(false), record(true)])
} finally {
  await browser.close()
  await server?.close()
}
