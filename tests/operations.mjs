import assert from 'node:assert/strict'

export async function operationsBrowser({ oven, buyer, page, config, settle, next, setReturnUrl }) {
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
  // Keep the gateway route installed across both orders. Changing the route
  // while Chromium loads the receipt can interrupt requests already in flight.
  const url = buyer.url()
  await buyer.getByRole('heading', { name: 'Menunggu pembayaran' }).waitFor()
  setReturnUrl(url)
  const response = buyer.waitForResponse(
    (r) => r.url().endsWith('/payment-session') && r.request().method() === 'POST',
  )
  await buyer.getByRole('button', { name: 'Lanjutkan pembayaran' }).click()
  assert.equal((await response).status(), 200)
  await buyer.waitForURL(url + '?transaction_status=settlement&status_code=200')
  await buyer.getByRole('heading', { name: 'Menunggu pembayaran' }).waitFor()
  await buyer.getByText('Terhubung langsung').waitFor()
  await page.getByText('Terhubung langsung').waitFor()
  await settle()
  await buyer.getByRole('heading', { name: 'Pembayaran diterima' }).waitFor()
  const view = page.locator('.operations')
  const button = (name) => view.getByRole('button', { name, exact: true })
  async function capture(name, width = 360) {
    const page = name === 'kitchen' ? oven : view.page()
    await page.setViewportSize({ width, height: 820 })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + width)
    if (process.env.BARA_CAPTURES)
      await page
        .locator('.operations')
        .screenshot({ path: process.env.BARA_CAPTURES + '/' + name + width + '.png' })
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
  const kitchen = oven.locator('.operations')
  await kitchen.getByText(/Potong tipis/).waitFor({ timeout: 4000 })
  await buyer.getByRole('heading', { name: 'Pesanan diterima' }).waitFor({ timeout: 4000 })
  assert.doesNotMatch(await kitchen.innerText(), /Kadek|812345|Rp|Lunas/)
  await capture('kitchen')
  await capture('kitchen', 1440)
  await buyer.context().setOffline(true)
  await buyer.getByText(/Terakhir diperbarui .* WITA/).waitFor({ timeout: 3000 })
  await buyer.getByRole('button', { name: 'Coba lagi', exact: true }).waitFor({ timeout: 3000 })
  if (process.env.BARA_CAPTURES)
    await buyer.screenshot({ path: process.env.BARA_CAPTURES + '/offline360.png' })
  for (const action of ['Mulai siapkan', 'Mulai panggang', 'Selesai kemas'])
    await kitchen.getByRole('button', { name: action, exact: true }).press('Enter')
  await view.locator('article').getByText('Sudah dikemas', { exact: true }).waitFor({ timeout: 4000 })
  // Simulate a failed session check even if the normal 30 s tick has not fired.
  await buyer.evaluate(() => {
    const original = window.fetch
    window.fetch = (url, init) =>
      String(url).endsWith('/session') ? Promise.reject(new TypeError('offline')) : original(url, init)
    window.restoreSession = () => {
      window.fetch = original
    }
    const channel = new BroadcastChannel('bara-access')
    channel.postMessage('refresh')
    channel.close()
  })
  await buyer.getByText('Koneksi terputus. Coba lagi.', { exact: true }).waitFor({ timeout: 3000 })
  await buyer.getByRole('button', { name: 'Coba lagi', exact: true }).waitFor({ timeout: 3000 })
  await buyer.evaluate(() => window.restoreSession())
  await buyer.context().setOffline(false)
  await buyer.getByRole('heading', { name: 'Sudah dikemas' }).waitFor({ timeout: 4000 })
  await buyer.getByText('Terhubung langsung').waitFor()
  await button('Lihat rincian').click()
  await button('Siap diambil').click()
  await view.locator('article').getByText('Siap diambil', { exact: true }).waitFor()
  await buyer.getByRole('heading', { name: 'Siap diambil' }).waitFor()
  await button('Lihat rincian').click()
  await view.getByLabel('Sudah diserahkan').check()
  await button('Selesaikan pesanan').press('Enter')
  await view.getByText('Tidak ada pesanan di antrean ini.').waitFor()
  await buyer.getByRole('heading', { name: 'Pesanan selesai' }).waitFor()
  await page.goto(config.staffOrigin + '/staf/laporan')
  await view.getByLabel('Tanggal laporan').fill('2026-12-16')
  await view.getByText('Dana masuk bruto').waitFor()
  assert.match(await view.innerText(), /Selesai\s+1\b/)
  await capture('report')
  await page.goto(config.staffOrigin + '/staf/pesanan')
  await view.locator('summary').click()
  await view.getByLabel('Tahap pesanan').selectOption('COMPLETED')
  await button('Terapkan').hover()
  assert.equal(await button('Terapkan').evaluate((el) => getComputedStyle(el).color), 'rgb(251, 247, 240)')
  await button('Terapkan').click()
  await view.locator('article').getByText('Pesanan selesai', { exact: true }).waitFor()
  await capture('filter')
}
