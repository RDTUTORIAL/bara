import { lockInventory, usage } from '../orders/inventory.js'
import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import type { Prisma } from '../generated/prisma/client.js'
import { Database } from '../database.js'
import type { Input } from '../access/contracts.js'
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
function match(req: AccessRequest, version: number) {
  const etag = req.get('If-Match')
  if (!etag) fail(428, 'VERSION_REQUIRED', 'Sertakan versi terakhir.')
  if (etag !== '"' + version + '"')
    fail(412, 'VERSION_CHANGED', 'Data sudah berubah. Muat ulang sebelum menyimpan.')
}
function unique(keys: (string | number)[]) {
  if (new Set(keys).size !== keys.length) invalid()
}

async function staffStore(tx: Tx, day: string) {
  const { timeZone: _, ...store } = await settings(tx)
  const slots = await kitchenHours(tx, day)
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    capacity: slots.find((s) => s.startsAt.getTime() === midnight(day) + hour * 3600000)?.capacity ?? 0,
  }))
  const items = await tx.product.findMany({
    select: { slug: true, limits: { where: { localDate: new Date(day) } } },
    orderBy: { slug: 'asc' },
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

  @Endpoint('editProduct')
  editProduct(@Req() req: AccessRequest, @Param('slug') slug: string, @Body() data: Input<'editProduct'>) {
    return this.write(req, 'PRODUCT_CHANGED', slug, async (tx, day) => {
      const previous = await tx.product.findUnique({ where: { slug } })
      if (!previous) return missing()
      match(req, previous.version)
      const { variants = [], options = [], active } = data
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
      await tx.product.update({ where: { slug }, data: { active, version: { increment: 1 } } })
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
          (await tx.product.count({ where: { slug: { in: plan.limits.map((l) => l.slug) } } })) !==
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
