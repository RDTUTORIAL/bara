import { bases, cheeses, choices, crustPrice, extras, largePrice, pizzas, pizzaSrc, zones } from '../../../src/order.ts'
import { Database } from '../dist/database.js'
import { readConfig } from '../dist/config.js'

const { databaseUrl } = readConfig(process.env)
const db = new Database(databaseUrl)

// Use the existing demo as the source of local fixtures until the catalog moves to the API.
const products = pizzas.map(({ price, ...pizza }, i) => ({ ...pizza, position: i + 1, image: pizzaSrc(pizza.slug) }))
products.push({
  slug: 'racik', name: 'Pizza racikanmu', ingredients: '', filters: [], origins: [],
  image: '/img/method-dough-base.webp',
})
const variants = pizzas.flatMap(({ slug: productSlug, price }) => [
  { productSlug, sizeCm: 28, price },
  { productSlug, sizeCm: 33, price: price + largePrice },
])
variants.push({ productSlug: 'racik', sizeCm: 28, price: crustPrice })

const options = []
const prices = []
for (const [kind, items] of Object.entries({ extra: extras, base: bases, cheese: cheeses, topping: choices })) {
  const slugs = kind === 'extra' ? pizzas.map(p => p.slug) : ['racik']
  for (const { id: code, name, image, price } of items) {
    options.push({ kind, code, name, image: image ? '/img/' + image + '.webp' : null })
    for (const productSlug of slugs) prices.push({ productSlug, kind, code, price })
  }
}

const deliveryZones = zones.map(({ code, name, fee, eta }) => {
  const [minMinutes, maxMinutes] = eta.split('–').map(Number)
  return { code, name, fee, minMinutes, maxMinutes }
})

try {
  await db.$transaction([
    db.storeSettings.createMany({
      data: [{ id: 1, opensAtMinute: 16 * 60, closesAtMinute: 23 * 60 }], skipDuplicates: true,
    }),
    db.product.createMany({ data: products, skipDuplicates: true }),
    db.variant.createMany({ data: variants, skipDuplicates: true }),
    db.option.createMany({ data: options, skipDuplicates: true }),
    db.productOption.createMany({ data: prices, skipDuplicates: true }),
    db.deliveryZone.createMany({ data: deliveryZones, skipDuplicates: true }),
  ])
  console.log('Data awal BARA tersedia. Data yang sudah ada dipertahankan.')
} catch {
  console.error('Pengisian data awal gagal. Periksa koneksi dan migrasi lokal.')
  process.exitCode = 1
} finally {
  await db.$disconnect()
}
