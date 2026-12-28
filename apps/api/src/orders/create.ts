import { randomBytes } from 'node:crypto'
import type { Prisma } from '../generated/prisma/client.js'
import type { Input } from '../access/contracts.js'
import { fail, type AccessRequest } from '../access/http.js'
import { recheckQuote } from '../catalog/controller.js'
import { businessDay } from '../catalog/rules.js'

export function normalize(data: Input<'createOrder'>) {
  const phone = data.contact.phone.replace(/[\s()-]/g, '').replace(/^(?:\+?62|0)/, '+62')
  return { ...data, contact: { ...data.contact, phone }, note: data.note || undefined }
}

export async function create(
  tx: Prisma.TransactionClient,
  session: AccessRequest['current'],
  now: Date,
  data: Input<'createOrder'>,
  merchantId?: string,
) {
  const { quoteId, contact, address, note, paymentMethod } = data
  const { result, rows, zone, slot } = await recheckQuote(tx, now, session.id, quoteId)
  if (Boolean(zone) !== Boolean(address))
    fail(400, 'INVALID_INPUT', zone ? 'Lengkapi alamat antar.' : 'Hapus alamat untuk ambil sendiri.')
  if (result.items.length > 30) fail(400, 'INVALID_INPUT', 'Batas 30 pilihan pizza per pesanan.')
  const held = new Map<string, number>()
  const items = result.items.map((line, position) => {
    const { slug, sizeCm, qty, unitPrice } = line
    const product = rows.find((p) => p.slug === slug)!
    held.set(slug, (held.get(slug) ?? 0) + qty)
    const options = product.options
      .filter((o) => {
        if (!('recipe' in line)) return o.kind === 'extra' && line.extras.includes(o.code)
        const { base, cheese, toppings } = line.recipe
        return (
          (o.kind === 'base' && base === o.code) ||
          (o.kind === 'cheese' && cheese === o.code) ||
          (o.kind === 'topping' && toppings.includes(o.code))
        )
      })
      .map(({ kind, code, name, price }) => ({ kind, code, name, price }))
    return {
      position,
      slug,
      name: product.name,
      sizeCm,
      qty,
      unitPrice,
      basePrice: product.variants.find((v) => v.sizeCm === sizeCm)!.price,
      options: { create: options },
    }
  })
  const startsAt = new Date(slot.startsAt)
  const prepStartAt = new Date(slot.prepStartAt)
  const kitchenSlotId = new Date(prepStartAt)
  kitchenSlotId.setUTCMinutes(0, 0, 0)
  // A promise may fall in an hour with no kitchen plan. Never grant capacity here.
  await tx.serviceSlot.upsert({
    where: { startsAt },
    create: { startsAt, endsAt: new Date(slot.endsAt), capacity: 0 },
    update: {},
  })
  const localDate = new Date(businessDay(now))
  const number = 'BR-' + randomBytes(8).toString('hex').toUpperCase()
  const { id } = await tx.order.create({
    data: {
      number,
      quoteId,
      userId: session.userId,
      createdAt: now,
      mode: result.fulfillment.mode,
      zone: zone?.code,
      zoneName: zone?.name,
      slotId: startsAt,
      kitchenSlotId,
      prepStartAt,
      subtotal: result.subtotal,
      deliveryFee: result.deliveryFee,
      total: result.total,
      contact: { create: { ...contact, address, note } },
      items: { create: items },
      reservations: { create: Array.from(held, ([productSlug, qty]) => ({ localDate, productSlug, qty })) },
      payment: {
        create: {
          merchantId,
          reference: merchantId ? number : null,
          amount: result.total,
          method: paymentMethod,
          payBy: new Date(now.getTime() + 900000),
        },
      },
      history: {
        create: {
          version: 1,
          at: now,
          actor: session.userId ? 'CUSTOMER' : 'GUEST',
          status: 'AWAITING_PAYMENT',
          reason: 'ORDER_CREATED',
        },
      },
      ...(!session.userId && { grants: { create: { sessionId: session.id, readOnly: false } } }),
    },
    select: { id: true },
  })
  await tx.$queryRaw`SELECT pg_notify('bara_orders', ${id})::text`
  return id
}
