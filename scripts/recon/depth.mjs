// Supplemental GPU exercise. Hide the renderer string in this test context only so
// a software-only CI machine can compile the GLSL and exercise unmount/re-entry.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'docs/build/video/v2'
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4292 } })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const viewport = { width: 1152, height: 720 }
const context = await browser.newContext({ viewport, recordVideo: { dir, size: viewport } })
const page = await context.newPage()
const video = page.video()
const info = { viewport, errors: [], warnings: [], frames: [] }
page.on('pageerror', (e) => info.errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') info.errors.push(m.text())
  if (m.type() === 'warning') info.warnings.push(m.text())
})
await page.addInitScript(() => {
  const get = WebGL2RenderingContext.prototype.getExtension
  WebGL2RenderingContext.prototype.getExtension = function (ext) {
    return ext === 'WEBGL_debug_renderer_info' ? null : get.call(this, ext)
  }
})
const wait = (ms) => page.waitForTimeout(ms)
async function drive(id, into, seconds) {
  await page.evaluate(
    async ({ id, into, seconds }) => {
      const el = document.getElementById(id)
      const top = el.getBoundingClientRect().top + scrollY
      const start = scrollY
      const length = el.offsetHeight - innerHeight
      const end = top + length * into
      if (!seconds) {
        scrollTo(0, end)
        return
      }
      const time = performance.now()
      await new Promise((resolve) => {
        function draw(t) {
          const f = Math.max(0, Math.min((t - time) / (seconds * 1000), 1))
          window.scrollTo({ top: start + (end - start) * f, behavior: 'instant' })
          if (f < 1) requestAnimationFrame(draw)
          else resolve()
        }
        requestAnimationFrame(draw)
      })
    },
    { id, into, seconds },
  )
}
async function verify(kind) {
  const canvas = page.locator('.depth-' + kind + '.ready canvas')
  await canvas.waitFor({ timeout: 8500 })
  const dims = await canvas.evaluate((c) => [c.width, c.height, c.clientWidth, c.clientHeight])
  assert.ok(dims[0] > 0 && dims[0] <= dims[2] * 1.5 + 1 && dims[1] <= dims[3] * 1.5 + 1)
  info.frames.push({ kind, dims, y: await page.evaluate(() => scrollY) })
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await verify('board')
  await wait(1600)
  await page.mouse.move(330, 430)
  await page.mouse.move(795, 525, { steps: 12 })
  await wait(650)
  await drive('cara', 0, 0)
  await verify('kitchen')
  await drive('cara', 0.133, 2.1)
  await drive('cara', 0.509, 3.9)
  await drive('cara', 0.625, 1.6)
  await wait(1200)
  await drive('cara', 0.985, 3.2)
  await drive('kotak', 0, 0)
  await verify('box')
  await drive('kotak', 0.28, 2.2)
  await wait(450)
  await drive('kotak', 0.68, 3.1)
  await wait(800)
  await drive('kotak', 0.23, 2)
  await drive('kotak', 0.72, 1.65)
  await wait(900)
  await drive('cara', 0.62, 0)
  await verify('kitchen')
  await wait(800)
  await page.evaluate(() => scrollTo(0, 0))
  await verify('board')
  await wait(750)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.querySelector('canvas'))
  assert.deepEqual(info.errors, [])
} finally {
  await context.close()
  await video.saveAs(dir + '/depth.webm')
  await video.delete()
  await browser.close()
  await server.close()
  await writeFile('docs/build/v2-depth.json', JSON.stringify(info, null, 2) + '\n')
  console.log(info.frames, info.errors, info.warnings.length)
}
