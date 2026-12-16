// Higher-resolution sweep inside each pinned parent, independent of wheel sampling.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const phase = process.argv[2]
const ref = phase === 'reference'
const dir = 'docs/parity/' + phase
const server = ref
  ? null
  : await preview({
      preview: { host: '127.0.0.1', port: 4290 },
      build: { outDir: process.env.CAPTURE_DIST || 'dist' },
    })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
await mkdir(dir + '/pins', { recursive: true })
async function sweep(device) {
  const { layout, viewport } = JSON.parse(await readFile(dir + '/' + device + '.json'))
  const page = await browser.newPage({
    viewport,
    isMobile: device === 'mobile',
    hasTouch: device === 'mobile',
  })
  await page.goto(
    ref
      ? 'https://jiro.build/preview/template/food-drink/pizzeria-landing-page-pala'
      : server.resolvedUrls.local[0],
  )
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1750)
  const output = {}
  for (const [idx, s] of layout.section.entries()) {
    if (!s.travel) continue
    const action = s.id === 'method' || s.id === 'cara'
    const keys = []
    for (let i = 0; i <= 100; i += 2) {
      const at = Math.round(s.y + (s.travel * i) / 100)
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), at)
      await page.waitForTimeout(i === 0 ? 850 : 80)
      if ((i === 50 && action) || (idx === 0 && i === 0)) {
        output[action ? 'study' : 'title'] = await page.evaluate((action) => {
          const elements = [...document.querySelectorAll(action ? '#method *,#cara *' : 'h1,h1 *')].filter(
            (e) => e.offsetWidth > 0 && e.offsetHeight > 0,
          )
          const rect = (e) => {
            const r = e.getBoundingClientRect(),
              c = getComputedStyle(e)
            return [
              r.x,
              r.y,
              r.width,
              r.height,
              parseFloat(c.fontSize),
              c.lineHeight,
              c.letterSpacing,
              c.fontWeight,
            ].map((x) => (Number.isFinite(x) ? +x.toFixed(1) : x))
          }
          const text = elements
            .filter((e) => e.children.length === 0 && e.textContent.trim())
            .sort(
              (a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize),
            )
          const step = elements.filter((e) => e.tagName === 'BUTTON')
          const caption = elements
            .filter(
              (e) => (e.tagName === 'P' && e.textContent.length > 22) || e.classList.contains('lesson-note'),
            )
            .at(-1)
          return {
            largest: text.slice(0, 3).map(rect),
            buttons: step.map(rect),
            caption: caption ? rect(caption) : null,
          }
        }, action)
      }
      const pos = await page.evaluate(() => Math.round(scrollY))
      keys.push([i, at, pos])
      await page.screenshot({ path: dir + '/pins/' + device + '-' + s.id + '-' + i + '.jpg', quality: 58 })
    }
    output[s.id] = keys
  }
  await writeFile(dir + '/pins/' + device + '.json', JSON.stringify(output, null, 2))
  console.log(phase, device, output.title?.largest[0], output.study.caption)
  await page.close()
}
try {
  await Promise.all(['desktop', 'mobile'].map(sweep))
} finally {
  await browser.close()
  await server?.close()
}
