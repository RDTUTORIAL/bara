import assert from 'node:assert/strict'
import sharp from 'sharp'

// Leaves the menu as it found it, so later order tests keep their five products.
export async function menuTests(base, db, owner, kitchen, buyer) {
  const png = await sharp({ create: { width: 800, height: 700, channels: 3, background: '#a52' } }).png().toBuffer()
  const upload = (c, body = png, headers = {}) =>
    fetch(base + '/api/v1/staff/images', {
      method: 'POST', body,
      headers: { origin: 'http://127.0.0.1:5184', cookie: c.state.cookie, 'x-csrf-token': c.state.csrf, 'content-type': 'image/png', ...headers },
    })
  assert.equal((await upload(kitchen)).status, 403)
  assert.equal((await upload(owner, png, { 'x-csrf-token': '' })).status, 403)
  assert.equal((await upload(owner, Buffer.from('nope'))).status, 422)
  const saved = await upload(owner)
  assert.equal(saved.status, 201)
  const { id: image, url } = await saved.json()
  const file = await fetch(base + url + '-thumb.webp')
  assert.equal(file.headers.get('content-type'), 'image/webp')
  assert.equal((await sharp(Buffer.from(await file.arrayBuffer())).metadata()).width, 256)
  for (const path of ['/media/..%2f..%2fetc%2fpasswd', '/media/' + image, '/media/' + crypto.randomUUID() + '-full.webp'])
    assert.equal((await fetch(base + path)).status, 404)

  const pizza = {
    name: 'Jamur Kintamani', ingredients: 'Jamur, mozzarella, bawang putih', filters: ['Vegetarian'],
    origins: ['shallot'], image, active: true, capacity: 5,
    variants: [{ sizeCm: 28, price: 95000 }, { sizeCm: 33, price: 120000 }],
  }
  const list = '/staff/products'
  await kitchen.call('POST', list, pizza, 403)
  await owner.call('POST', list, { ...pizza, image: crypto.randomUUID() }, 422)
  await owner.call('POST', list, { ...pizza, variants: [pizza.variants[0], pizza.variants[0]] }, 422)
  await owner.call('POST', list, { ...pizza, variants: [pizza.variants[0]] }, 400)
  await owner.call('POST', list, { ...pizza, name: 'matah' }, 409)
  const added = (await owner.call('POST', list, pizza, 201)).value
  assert.equal(added.slug, 'jamur-kintamani')
  assert.equal(added.image, url)
  assert.equal(added.available, true)
  assert.deepEqual(added.options.map((o) => o.kind + o.code), ['extrabasil', 'extrakeju', 'extramatah'])
  const items = (await buyer.call('GET', '/catalog', undefined, 200)).value.items
  assert.deepEqual(items.map((p) => p.slug), ['racik', 'margherita', 'matah', 'pedas', 'bianca', 'jamur-kintamani'])

  const path = list + '/jamur-kintamani'
  const v = (n) => ({ 'If-Match': '"' + n + '"' })
  const order = { items: [{ slug: added.slug, sizeCm: 33, extras: ['keju'], qty: 1 }], fulfillment: { mode: 'PICKUP', slotId: 'ASAP' } }
  const quote = (await buyer.call('POST', '/quotes', order, 201)).value
  assert.equal(quote.total, 135000)
  await owner.call('PATCH', path, { name: 'Matah' }, 409, v(1))
  const renamed = (await owner.call('PATCH', path, { name: 'Jamur Bangli', filters: [] }, 200, v(1))).value
  assert.deepEqual([renamed.name, renamed.slug, renamed.filters, renamed.version], ['Jamur Bangli', added.slug, [], 2])
  assert.equal((await buyer.call('POST', '/quotes/' + quote.id + '/confirm', undefined, 409)).value.code, 'PRICE_CHANGED')
  await owner.call('PATCH', list + '/racik', { name: 'Lain' }, 422, v(1))

  await owner.call('DELETE', list + '/racik', undefined, 409, v(1))
  await kitchen.call('DELETE', path, undefined, 403, v(2))
  await owner.call('DELETE', path, undefined, 428)
  await owner.call('DELETE', path, undefined, 412, v(1))
  await owner.call('DELETE', path, undefined, 200, v(2))
  await owner.call('DELETE', path, undefined, 404, v(3))
  await owner.call('PATCH', path, { active: true }, 404, v(3))
  assert.equal((await buyer.call('GET', '/catalog', undefined, 200)).value.items.length, 5)
  assert.ok(!(await owner.call('GET', '/staff/store', undefined, 200)).value.limits.some((l) => l.slug === added.slug))
  await buyer.call('POST', '/quotes', order, 422)
  // The old address stays with the removed pizza.
  const again = (await owner.call('POST', list, pizza, 201)).value
  assert.equal(again.slug, 'jamur-kintamani-2')
  for (let n = 0; n < 7; n++) await owner.call('POST', list, { ...pizza, name: 'Coba ' + n }, 201)
  assert.equal((await owner.call('POST', list, { ...pizza, name: 'Terlalu banyak' }, 409)).value.code, 'MENU_FULL')
  assert.equal(await db.auditLog.count({ where: { action: 'PRODUCT_REMOVED' } }), 1)
  const extra = { slug: { notIn: ['racik', 'margherita', 'matah', 'pedas', 'bianca'] } }
  await db.dailyLimit.deleteMany({ where: { product: extra } })
  await db.productOption.deleteMany({ where: { product: extra } })
  await db.variant.deleteMany({ where: { product: extra } })
  await db.product.deleteMany({ where: extra })
}
