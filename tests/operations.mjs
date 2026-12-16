import assert from 'node:assert/strict'

export async function operationsBrowser({ buyer, page, config, settle, next }) {
  // Checkout the pizza left in the second tab. The gateway stays entirely local.
  await buyer.goto(config.shopOrigin + '/checkout')
  await buyer.locator('[name=name]').fill('Kadek')
  await buyer.locator('[name=phone]').fill('081234567890')
  await next.click()
  await buyer.locator('[name=delivery]').last().check()
  await buyer.locator('[name=time]').selectOption('ASAP')
  await next.click()
  await buyer.getByText(/Berlaku sampai/).waitFor()
  await next.click()
  await buyer.waitForURL('**/pesanan/*')
  await buyer.unroute('https://app.sandbox.midtrans.com/**')
  const url = buyer.url() + '?return=local'
  await buyer.route('https://app.sandbox.midtrans.com/**', (route) =>
    route.fulfill({ status: 302, headers: { location: url } }),
  )
  await buyer.getByRole('heading', { name: 'Menunggu pembayaran' }).waitFor()
  const response = buyer.waitForResponse(
    (r) => r.url().endsWith('/payment-session') && r.request().method() === 'POST',
  )
  await buyer.getByRole('button', { name: 'Lanjutkan pembayaran' }).click()
  assert.equal((await response).status(), 200)
  await buyer.waitForURL('**/pesanan/*?return=local')
  await settle()
  await buyer.reload()
  await buyer.getByRole('heading', { name: 'Pembayaran diterima' }).waitFor()
  await page.bringToFront()
  await page.reload()
  const view = page.locator('.operations')
  const button = (name) => view.getByRole('button', { name, exact: true })
  async function capture(name, width = 360) {
    await page.setViewportSize({ width, height: 820 })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + width)
    if (process.env.BARA_CAPTURES)
      await view.screenshot({ path: process.env.BARA_CAPTURES + '/' + name + width + '.png' })
  }
  await button('Lihat rincian').click()
  await view.getByText(/Kadek/).waitFor()
  // Drop queue reads while keeping session checks online.
  await page.evaluate(() => {
    const original = window.fetch
    window.fetch = (url, init) =>
      String(url).includes('/staff/orders') ? Promise.reject(new TypeError('offline')) : original(url, init)
    window.restoreOrders = () => {
      window.fetch = original
    }
  })
  await button('Muat ulang').click()
  await view.getByRole('alert').waitFor()
  assert.doesNotMatch(await view.innerText(), /Kadek|Terima pesanan/)
  await page.evaluate(() => window.restoreOrders())
  await button('Muat ulang').click()
  await button('Lihat rincian').click()
  await view.getByLabel('Catatan dapur').fill('Potong tipis')
  for (const width of [768, 1024, 1440, 1920, 360]) await capture('cashier', width)
  await button('Terima pesanan').press('Enter')
  await view.locator('article').getByText('Pesanan diterima', { exact: true }).waitFor()
  await button('Dapur').click()
  await view.getByText(/Potong tipis/).waitFor()
  assert.doesNotMatch(await view.innerText(), /Kadek|812345|Rp|Lunas/)
  await capture('kitchen')
  await capture('kitchen', 1440)
  for (const action of ['Mulai siapkan', 'Mulai panggang', 'Selesai kemas'])
    await button(action).press('Enter')
  await view.getByText('Sudah dikemas', { exact: true }).waitFor()
  await button('Kasir').click()
  await button('Lihat rincian').click()
  await button('Siap diambil').click()
  await view.locator('article').getByText('Siap diambil', { exact: true }).waitFor()
  await buyer.reload()
  await buyer.getByRole('heading', { name: 'Siap diambil' }).waitFor()
  await button('Lihat rincian').click()
  await view.getByLabel('Sudah diserahkan').check()
  await button('Selesaikan pesanan').press('Enter')
  await view.getByText('Tidak ada pesanan di antrean ini.').waitFor()
  await buyer.reload()
  await buyer.getByRole('heading', { name: 'Pesanan selesai' }).waitFor()
  await button('Laporan').click()
  await view.getByLabel('Tanggal laporan').fill('2026-12-16')
  await view.getByText('Dana masuk bruto').waitFor()
  assert.match(await view.innerText(), /Selesai\s+1\b/)
  await capture('report')
  await button('Kasir').click()
  await view.locator('summary').click()
  await view.getByLabel('Tahap pesanan').selectOption('COMPLETED')
  await button('Terapkan').hover()
  assert.equal(await button('Terapkan').evaluate((el) => getComputedStyle(el).color), 'rgb(251, 247, 240)')
  await button('Terapkan').click()
  await view.locator('article').getByText('Pesanan selesai', { exact: true }).waitFor()
  await capture('filter')
}
