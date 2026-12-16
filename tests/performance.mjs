import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const records = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
    })
    const consoleEvents = []
    page.on('pageerror', (e) => consoleEvents.push(e.message))
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) consoleEvents.push(m.text())
    })
    await page.goto(process.env.BARA_URL || 'http://127.0.0.1:5173')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1400)
    const metrics = await page.evaluate(async () => {
      const frames = [],
        longTasks = []
      const observer = new PerformanceObserver((list) =>
        longTasks.push(...list.getEntries().map((entry) => Math.round(entry.duration))),
      )
      observer.observe({ type: 'longtask' })
      const total = document.documentElement.scrollHeight - innerHeight
      const duration = 15000
      const start = performance.now()
      let previous = start
      await new Promise((resolve) => {
        function step(t) {
          if (t > previous) frames.push(t - previous)
          previous = t
          const u = Math.min(1, (t - start) / duration)
          scrollTo({ top: total * (1 - Math.abs(2 * u - 1)), behavior: 'instant' })
          if (u === 1) resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      })
      await new Promise((r) => setTimeout(r, 300))
      observer.disconnect()
      const averageFps = (1000 * frames.length) / frames.reduce((a, b) => a + b, 0)
      frames.sort((a, b) => a - b)
      return {
        total,
        duration,
        frames: frames.length,
        averageFps: +averageFps.toFixed(1),
        medianMs: +frames[Math.floor(frames.length * 0.5)].toFixed(1),
        p95Ms: +frames[Math.floor(frames.length * 0.95)].toFixed(1),
        longTasks,
        webgl: !!document.querySelector('.depth.ready'),
      }
    })
    records.push({ width, height, consoleEvents, ...metrics })
    console.log(records.at(-1))
    await page.close()
  }
  await writeFile('docs/build/v2-scroll.json', JSON.stringify(records, null, 2) + '\n')
  for (const r of records) {
    assert.deepEqual(r.consoleEvents, [])
    assert.ok(r.longTasks.every((t) => t <= 200))
  }
} finally {
  await browser.close()
}
