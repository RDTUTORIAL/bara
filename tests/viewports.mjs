// Horizontal overflow and readable scale from a 320px phone to a 4K TV, plus browser zoom equivalents.
import { chromium } from 'playwright'
const base = process.env.BARA_URL || 'http://127.0.0.1:5183'
const shots = process.env.SHOTS
const sizes = (process.env.SIZES || '320x568,360x800,480x270,768x1024,960x540,1280x720,1366x650,1920x1080,2560x1440,3440x1440,3840x2160')
  .split(',').map((s) => s.split('x').map(Number))
const paths = (process.env.PATHS || '/,/menu/matah,/racik,/checkout').split(',')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
// PIZZAS=12 fills the menu to its limit without touching the database.
const extra = Number(process.env.PIZZAS || 0) - 4
const names = ['Jamur Kintamani', 'Ikan Asap Jimbaran', 'Keju Empat Rasa Bedugul Asli', 'Sate Lilit', 'Nangka', 'Udang Karangasem', 'Bebek Bengil Ubud', 'Sayur Kebun']
async function fill(route) {
  const response = await route.fetch()
  const catalog = await response.json()
  const base = catalog.items.find((p) => p.slug === 'matah')
  for (let i = 0; i < extra; i++) catalog.items.push({ ...base, slug: 'tambahan-' + i, name: names[i], image: '/media/contoh' })
  await route.fulfill({ response, json: catalog })
}
const failures = []
const queue = sizes.flatMap(([width, height]) => paths.map((path) => ({ width, height, path })))
async function worker() {
  for (let job; (job = queue.shift()); ) {
    const { width, height, path } = job
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    if (extra > 0) {
      await page.route('**/api/v1/catalog', fill)
      await page.route('**/media/**', (route) => route.fulfill({ path: 'public/img/small/pizza-pedas.webp' }))
    }
    await page.addInitScript(() => {
      const item = { slug: 'matah', large: false, extras: [], qty: 1 }
      localStorage.setItem('bara-cart-v1', JSON.stringify([item]))
    })
    await page.goto(base + path)
    await page.locator('h1').first().waitFor()
    await page.waitForTimeout(700)
    const name = width + 'x' + height + ' ' + path
    const check = async (label) => {
      const wide = await page.evaluate(() => {
        const list = []
        if (document.documentElement.scrollWidth > innerWidth) list.push('page')
        for (const el of document.querySelectorAll('.drawer, .cart-lines, main, .dash-main'))
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'clip' && getComputedStyle(el).overflowX !== 'visible') list.push(el.className || el.tagName)
        return list
      })
      if (wide.length) failures.push(name + ' ' + label + ': ' + wide.join(', '))
    }
    if (path === '/') {
      const small = await page.evaluate(() => {
        const size = parseFloat(getComputedStyle(document.querySelector('.menu-row h3')).fontSize)
        return size < Math.min(innerWidth / 120, innerHeight / 60) * 0.95 || size < 12
      })
      if (small) failures.push(name + ': menu names too small for this screen')
    }
    await check('page')
    const file = (kind) => shots + '/' + width + 'x' + height + (path.replaceAll('/', '_') || '_') + kind + '.png'
    if (shots) await page.screenshot({ path: file('') })
    if (path === '/') {
      await page.locator('[data-cart]').click()
      await page.locator('.cart-lines').waitFor()
      await page.waitForTimeout(500)
      await check('cart')
      if (shots) await page.screenshot({ path: file('cart') })
    }
    await page.close()
  }
}
await Promise.all([1, 2, 3, 4].map(worker))
await browser.close()
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}
console.log(sizes.length + ' viewports × ' + paths.length + ' pages without horizontal overflow')
