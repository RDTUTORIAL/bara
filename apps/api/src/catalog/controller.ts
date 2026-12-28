import {Midtrans} from '../payments/midtrans.js'
import { Body, Controller, Inject, Param, Query, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import { isDeepStrictEqual } from 'node:util'
import type { Prisma } from '../generated/prisma/client.js'
import { Database } from '../database.js'
import type { Input } from '../access/contracts.js'
import { maxToppings, quoteInput, slotQuery } from '../access/catalog-contracts.js'
import { AccessBoundary, AccessErrors, type AccessRequest, Endpoint, fail, missing } from '../access/http.js'
import { usage } from '../orders/inventory.js'
import { businessDay, isOpen, midnight, priceItems, schedule } from './rules.js'

export const CLOCK = Symbol('store clock')
type Tx = Prisma.TransactionClient
const snapshot = { isolationLevel: 'RepeatableRead' } as const

export async function products(tx: Tx, day: string, held?: Awaited<ReturnType<typeof usage>>) {
  // Keep related reads sequential on a single transaction connection.
  const counts = (held ?? (await usage(tx, day))).products
  const rows = await tx.product.findMany({
    where: { archivedAt: null },
    orderBy: [{ position: 'asc' }, { slug: 'asc' }],
    include: { variants: { select: { sizeCm: true, price: true }, orderBy: { sizeCm: 'asc' } } },
  })
  const prices = await tx.productOption.findMany({
    include: { option: true },
    orderBy: [{ kind: 'asc' }, { code: 'asc' }],
  })
  const limits = await tx.dailyLimit.findMany({ where: { localDate: new Date(day) } })
  return rows.map((product) => {
    const limit =
      (limits.find((row) => row.productSlug === product.slug)?.capacity ?? 0) -
      (counts.get(product.slug) ?? 0)
    const options = prices.filter((row) => row.productSlug === product.slug)
    const available =
      product.active &&
      limit > 0 &&
      (product.slug !== 'racik' ||
        ['base', 'cheese'].every((kind) => options.some((o) => o.kind === kind && o.available)))
    return {
      ...product,
      limit,
      available,
      options: options.map(({ option, price, available }) => ({ ...option, price, available })),
    }
  })
}

export async function menu(tx: Tx, day: string) {
  const rows = await products(tx, day)
  const items = rows.map(({ limit: _, position: _p, archivedAt: _a, ...product }) => product)
  return {
    version: items.map((p) => p.slug + '-' + p.version + '-' + Number(p.available)).join('.'),
    maxToppings,
    items,
  }
}

export async function settings(tx: Tx) {
  const { id: _, ...store } = await tx.storeSettings.findUniqueOrThrow({ where: { id: 1 } })
  const zones = await tx.deliveryZone.findMany({ orderBy: { code: 'asc' } })
  return { ...store, zones }
}

export function kitchenHours(tx: Tx, day: string) {
  const start = midnight(day)
  return tx.serviceSlot.findMany({
    where: { startsAt: { gte: new Date(start), lt: new Date(start + 86400000) } },
    orderBy: { startsAt: 'asc' },
  })
}

async function windows(tx: Tx, now: Date, request: Input<'slots'>, qty: number) {
  const store = await settings(tx)
  const zone =
    request.mode === 'DELIVERY' ? store.zones.find((z) => z.code === request.zone && z.active) : undefined
  if (request.mode === 'DELIVERY' && !zone)
    fail(422, 'INVALID_ZONE', 'Pilih wilayah antar yang tersedia.', [
      { path: 'zone', message: 'Wilayah tidak tersedia.' },
    ])
  const hours = await kitchenHours(tx, businessDay(now))
  const held = await usage(tx, businessDay(now))
  for (const hour of hours) hour.capacity -= held.hours.get(hour.startsAt.getTime()) ?? 0
  return { store, zone, held, slots: schedule(now, store, hours, qty, zone) }
}

export async function calculate(tx: Tx, now: Date, selection: Input<'quote'>) {
  const { fulfillment } = selection
  const qty = selection.items.reduce((sum, line) => sum + line.qty, 0)
  const { store, zone, held, slots } = await windows(tx, now, fulfillment, qty)
  if (!isOpen(now, store)) fail(409, 'STORE_CLOSED', 'Gerai sedang tidak menerima pesanan.')
  const rows = await products(tx, businessDay(now), held)
  const items = priceItems(rows, selection.items)
  const slot = slots.find((s) => fulfillment.slotId === 'ASAP' || s.id === fulfillment.slotId)
  if (!slot)
    return fail(409, 'SLOT_FULL', 'Waktu ini tidak tersedia. Pilih waktu lain atau kurangi jumlah pizza.')
  const subtotal = items.reduce((sum, line) => sum + line.lineTotal, 0)
  const deliveryFee = zone?.fee ?? 0
  const versions = {
    store: store.version,
    zone: zone?.version ?? null,
    products: rows.filter((p) => items.some((i) => i.slug === p.slug)).map((p) => [p.slug, p.version]),
  }
  const result = {
    items,
    fulfillment: { ...fulfillment, slotId: slot.id, startsAt: slot.startsAt, endsAt: slot.endsAt },
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    currency: 'IDR' as const,
  }
  return { versions, result, rows, slot, zone }
}

export async function recheckQuote(tx: Tx, now: Date, sessionId: string, id: string) {
  const saved = await tx.quote.findFirst({ where: { id, sessionId } })
  if (!saved) return missing()
  if (saved.expiresAt <= now) fail(409, 'QUOTE_EXPIRED', 'Penawaran sudah berakhir. Periksa harga lagi.')
  const current = await calculate(tx, now, quoteInput.parse(saved.selection))
  if (!isDeepStrictEqual(saved.snapshot, { versions: current.versions, result: current.result }))
    fail(409, 'PRICE_CHANGED', 'Harga atau layanan berubah. Periksa dan setujui kembali totalnya.')
  return { saved, ...current }
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Catalog {
  constructor(
    @Inject(Midtrans) private gateway:Midtrans,
    @Inject(Database) private db: Database,
    @Inject(CLOCK) private now: () => Date,
  ) {}

  @Endpoint('catalog')
  catalog() {
    return this.db.$transaction((tx) => menu(tx, businessDay(this.now())), snapshot)
  }

  @Endpoint('store')
  store() {
    return this.db.$transaction(async (tx) => {
      const now = this.now()
      const store = await settings(tx)
      return {
        ...store,
        zones: store.zones.filter((z) => z.active),
        open: isOpen(now, store),
        serverTime: now.toISOString(),
        paymentMethods: this.gateway.merchant ? ['SNAP'] : [],
        contact: null,
      }
    }, snapshot)
  }

  @Endpoint('slots')
  slots(@Query() query: unknown) {
    const request = slotQuery.safeParse(query)
    if (!request.success) return fail(400, 'INVALID_INPUT', 'Periksa cara penerimaan dan wilayah.')
    return this.db.$transaction(async (tx) => {
      const { slots } = await windows(tx, this.now(), request.data, 1)
      return { items: slots.map(({ id, startsAt, endsAt }) => ({ id, startsAt, endsAt })) }
    }, snapshot)
  }

  @Endpoint('quote')
  issue(@Req() req: AccessRequest, @Body() data: Input<'quote'>) {
    return this.db.$transaction(async (tx) => {
      const now = this.now()
      const current = await calculate(tx, now, data)
      const selection = {
        items: current.result.items.map(({ lineTotal: _, unitPrice: __, ...choice }) => choice),
        fulfillment: { ...data.fulfillment, slotId: current.result.fulfillment.slotId },
      }
      const expiresAt = new Date(now.getTime() + 300000)
      const { id } = await tx.quote.create({
        data: {
          selection,
          sessionId: req.current.id,
          snapshot: { versions: current.versions, result: current.result },
          expiresAt,
        },
        select: { id: true },
      })
      return { ...current.result, id, expiresAt: expiresAt.toISOString() }
    }, snapshot)
  }

  @Endpoint('confirmQuote')
  confirm(@Req() req: AccessRequest, @Param('id') id: string) {
    return this.db.$transaction(async (tx) => {
      const { saved, ...current } = await recheckQuote(tx, this.now(), req.current.id, id)
      return { ...current.result, id, expiresAt: saved.expiresAt.toISOString() }
    }, snapshot)
  }
}
