import { match } from '../access/mutations.js'
import { lockInventory, usage } from '../orders/inventory.js'
import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import type { Prisma } from '../generated/prisma/client.js'
import { Database } from '../database.js'
import type { Input } from '../access/contracts.js'
import { menuLimit } from '../access/catalog-contracts.js'
import { Media } from '../media.js'
import { lockMembership } from '../access/staff.js'
import {
  AccessBoundary,
  AccessErrors,
  type AccessRequest,
  Endpoint,
  fail,
  missing,
  unauthorized,
  audit,
} from '../access/http.js'
import { CLOCK, kitchenHours, menu, settings } from './controller.js'
import { businessDay, midnight } from './rules.js'

type Tx = Prisma.TransactionClient
const invalid = (): never => fail(422, 'INVALID_OPTION', 'Periksa jam, kapasitas dan pilihan menu.')
function unique(keys: (string | number)[]) {
  if (new Set(keys).size !== keys.length) invalid()
}

function sameName(items: { name: string }[], name: string) {
  if (items.some((p) => p.name.toLowerCase() === name.toLowerCase()))
    fail(409, 'NAME_TAKEN', 'Nama ini sudah ada di menu.', [{ path: 'name', message: 'Pilih nama lain.' }])
}
function slugOf(name: string) {
  const slug = name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return /^[a-z]/.test(slug) ? slug.slice(0, 32) : 'pizza-' + (slug || 'baru')
}

async function staffStore(tx: Tx, day: string) {
  const { timeZone: _, ...store } = await settings(tx)
  const slots = await kitchenHours(tx, day)
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    capacity: slots.find((s) => s.startsAt.getTime() === midnight(day) + hour * 3600000)?.capacity ?? 0,
  }))
  const items = await tx.product.findMany({
    where: { archivedAt: null },
    select: { slug: true, limits: { where: { localDate: new Date(day) } } },
    orderBy: [{ position: 'asc' }, { slug: 'asc' }],
  })
  const limits = items.map(({ slug, limits }) => ({ slug, capacity: limits[0]?.capacity ?? 0 }))
  return { ...store, day, hours, limits }
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Management {
  constructor(
    @Inject(Database) private db: Database,
    @Inject(CLOCK) private now: () => Date,
    @Inject(Media) private media: Media,
  ) {}

  @Endpoint('staffProducts')
  products() {
    return this.db.$transaction((tx) => menu(tx, businessDay(this.now())), {
      isolationLevel: 'RepeatableRead',
    })
  }

  @Endpoint('staffStore')
  async store(@Req() req: AccessRequest) {
    const result = await this.db.$transaction((tx) => staffStore(tx, businessDay(this.now())), {
      isolationLevel: 'RepeatableRead',
    })
    req.res.set('ETag', '"' + result.version + '"')
    return result
  }

  private async write<T extends { version: number }>(
    req: AccessRequest,
    action: string,
    target: string,
    change: (tx: Tx, day: string) => Promise<T>,
  ) {
    const result = await this.db.$transaction(async (tx) => {
      // The same transaction lock protects role changes and the version check for this single store.
      await lockMembership(tx)
      await lockInventory(tx)
      const actor = await tx.session.findFirst({
        where: {
          id: req.current.id,
          staff: true,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          user: { active: true, verifiedAt: { not: null }, role: { in: ['ADMIN', 'OWNER'] } },
        },
      })
      if (!actor?.userId) return unauthorized()
      const updated = await change(tx, businessDay(this.now()))
      await audit(tx, req.requestId, action, actor.userId, target)
      return updated
    })
    req.res.set('ETag', '"' + result.version + '"')
    return result
  }

  @Endpoint('uploadImage')
  upload(@Req() req: AccessRequest) {
    return this.media.upload(req)
  }

  private async photo(id: string) {
    if (!(await this.media.exists(id))) fail(422, 'IMAGE_MISSING', 'Unggah ulang fotonya.', [{ path: 'image', message: 'Foto tidak ditemukan.' }])
    return this.media.reference(id)
  }

  @Endpoint('createProduct')
  async createProduct(@Req() req: AccessRequest, @Body() data: Input<'createProduct'>) {
    const { variants, capacity, image: id, ...fields } = data
    unique(variants.map((v) => v.sizeCm))
    unique(fields.filters)
    unique(fields.origins)
    const image = await this.photo(id)
    return this.write(req, 'PRODUCT_CREATED', fields.name, async (tx, day) => {
      const current = await tx.product.findMany({ where: { archivedAt: null, slug: { not: 'racik' } } })
      if (current.length >= menuLimit) fail(409, 'MENU_FULL', 'Menu sudah penuh. Hapus satu pizza dulu.')
      sameName(current, fields.name)
      // A removed pizza keeps its address for old receipts, so its name gets a fresh one.
      const base = slugOf(fields.name)
      let slug = base
      for (let n = 2; await tx.product.findUnique({ where: { slug } }); n++) slug = base + '-' + n
      const { _max } = await tx.product.aggregate({ _max: { position: true } })
      const extras = await tx.productOption.findMany({
        where: { kind: 'extra' }, orderBy: { productSlug: 'asc' }, distinct: ['code'],
      })
      await tx.product.create({
        data: {
          ...fields, slug, image, position: (_max.position ?? 0) + 1,
          variants: { create: variants },
          options: { create: extras.map(({ kind, code, price }) => ({ kind, code, price })) },
          limits: { create: { localDate: new Date(day), capacity } },
        },
      })
      return (await menu(tx, day)).items.find((p) => p.slug === slug)!
    })
  }

  @Endpoint('removeProduct')
  async removeProduct(@Req() req: AccessRequest, @Param('slug') slug: string) {
    await this.write(req, 'PRODUCT_REMOVED', slug, async (tx) => {
      const previous = await tx.product.findFirst({ where: { slug, archivedAt: null } })
      if (!previous) return missing()
      match(req, previous.version)
      const others = await tx.product.count({ where: { archivedAt: null, slug: { notIn: ['racik', slug] } } })
      if (slug === 'racik' || !others) fail(409, 'MENU_REQUIRED', 'Menu butuh minimal satu pizza dan racikan.')
      return tx.product.update({
        where: { slug }, data: { active: false, archivedAt: this.now(), version: { increment: 1 } },
      })
    })
    return { ok: true }
  }

  @Endpoint('editProduct')
  async editProduct(@Req() req: AccessRequest, @Param('slug') slug: string, @Body() data: Input<'editProduct'>) {
    const { variants = [], options = [], image: id, ...fields } = data
    if (slug === 'racik' && (id || fields.name || fields.ingredients || fields.filters || fields.origins)) invalid()
    unique(fields.filters ?? [])
    unique(fields.origins ?? [])
    const image = id && (await this.photo(id))
    return this.write(req, 'PRODUCT_CHANGED', slug, async (tx, day) => {
      const previous = await tx.product.findFirst({ where: { slug, archivedAt: null } })
      if (!previous) return missing()
      match(req, previous.version)
      if (fields.name)
        sameName(await tx.product.findMany({ where: { archivedAt: null, slug: { not: slug } } }), fields.name)
      unique(variants.map((v) => v.sizeCm))
      unique(options.map((o) => o.kind + ':' + o.code))
      for (const { sizeCm, price } of variants) {
        const changed = await tx.variant.updateMany({ where: { productSlug: slug, sizeCm }, data: { price } })
        if (!changed.count) invalid()
      }
      for (const { code, kind, price, available } of options) {
        const changed = await tx.productOption.updateMany({
          where: { productSlug: slug, kind, code },
          data: { price, available },
        })
        if (!changed.count) invalid()
      }
      await tx.product.update({ where: { slug }, data: { ...fields, ...(image && { image }), version: { increment: 1 } } })
      return (await menu(tx, day)).items.find((p) => p.slug === slug)!
    })
  }

  @Endpoint('editZone')
  editZone(@Req() req: AccessRequest, @Param('code') code: string, @Body() data: Input<'editZone'>) {
    return this.write(req, 'ZONE_CHANGED', code, async (tx) => {
      const zone = await tx.deliveryZone.findUnique({ where: { code } })
      if (!zone) return missing()
      match(req, zone.version)
      return tx.deliveryZone.update({ where: { code }, data: { ...data, version: { increment: 1 } } })
    })
  }

  @Endpoint('editStore')
  editStore(@Req() req: AccessRequest, @Body() data: Input<'editStore'>) {
    return this.write(req, 'STORE_CHANGED', '1', async (tx, day) => {
      const previous = await tx.storeSettings.findUniqueOrThrow({ where: { id: 1 } })
      match(req, previous.version)
      const { plan, ...fields } = data
      if (
        (fields.opensAtMinute ?? previous.opensAtMinute) >= (fields.closesAtMinute ?? previous.closesAtMinute)
      )
        invalid()
      if (plan) {
        if (plan.day !== day) fail(409, 'DAY_CHANGED', 'Hari sudah berganti. Muat ulang jadwal.')
        unique(plan.hours.map((h) => h.hour))
        unique(plan.limits.map((l) => l.slug))
        const held = await usage(tx, day)
        if (
          plan.hours.some((h) => h.capacity < (held.hours.get(midnight(day) + h.hour * 3600000) ?? 0)) ||
          plan.limits.some((l) => l.capacity < (held.products.get(l.slug) ?? 0))
        )
          fail(409, 'CAPACITY_HELD', 'Kuota sudah dipakai pesanan. Periksa jumlahnya kembali.')
        const localDate = new Date(day)
        if (
          (await tx.product.count({ where: { archivedAt: null, slug: { in: plan.limits.map((l) => l.slug) } } })) !==
          plan.limits.length
        )
          invalid()
        for (const { hour, capacity } of plan.hours) {
          const startsAt = new Date(midnight(day) + hour * 3600000)
          await tx.serviceSlot.upsert({
            where: { startsAt },
            create: { startsAt, endsAt: new Date(startsAt.getTime() + 3600000), capacity },
            update: { capacity },
          })
        }
        for (const { slug: productSlug, capacity } of plan.limits) {
          await tx.dailyLimit.upsert({
            where: { localDate_productSlug: { localDate, productSlug } },
            create: { localDate, productSlug, capacity },
            update: { capacity },
          })
        }
      }
      await tx.storeSettings.update({ where: { id: 1 }, data: { ...fields, version: { increment: 1 } } })
      return staffStore(tx, day)
    })
  }
}
