import { dailyReport } from './report.js'
import { Body, Controller, Inject, Param, Query, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import type { Prisma, Role } from '../generated/prisma/client.js'
import type { Input } from '../access/contracts.js'
import { operationRoutes } from '../access/operation-contracts.js'
import {
  AccessBoundary,
  AccessErrors,
  type AccessRequest,
  Endpoint,
  audit,
  denied,
  fail,
  missing,
  unauthorized,
} from '../access/http.js'
import { claimKey, match } from '../access/mutations.js'
import { lockMembership } from '../access/staff.js'
import { CLOCK } from '../catalog/controller.js'
import { midnight } from '../catalog/rules.js'
import { Database } from '../database.js'
import { lockInventory } from '../orders/inventory.js'
import { overview, summary } from '../orders/receipt.js'
import { transition } from '../payments/state.js'
import { actions, allocate, cashier, kitchen, nextStatus, permitted } from './rules.js'

const items = {
  orderBy: { position: 'asc' },
  select: {
    slug: true,
    name: true,
    qty: true,
    sizeCm: true,
    options: { select: { name: true }, orderBy: [{ kind: 'asc' }, { code: 'asc' }] },
  },
} satisfies Prisma.Order$itemsArgs
const queue = {
  ...overview,
  ticket: true,
  items,
  history: { where: { reason: 'PAYMENT_VERIFIED' }, select: { at: true }, take: 1 },
} as const
type Row = Prisma.OrderGetPayload<{ include: typeof queue }>
function lines(rows: { slug: string; name: string; qty: number; sizeCm: number; options: { name: string }[] }[]) {
  return rows.map((line) => ({ ...line, options: line.options.map((option) => option.name) }))
}
function display(row: Row, role: Role, now: Date) {
  const elapsed =
    row.fulfillmentStatus === 'AWAITING_ACCEPTANCE' && row.payment?.status === 'PAID'
      ? now.getTime() - (row.history[0]?.at ?? row.createdAt).getTime()
      : 0
  return {
    ...summary(row),
    items: lines(row.items),
    zoneName: row.zoneName ?? undefined,
    prepStartAt: row.prepStartAt.toISOString(),
    actions: actions(row, row.payment!.status, role),
    ticketId: row.ticket?.id,
    attention: elapsed >= 300000 ? 'ESCALATED' : elapsed >= 180000 ? 'REMINDER' : undefined,
  }
}
const invalid = () => fail(400, 'INVALID_INPUT', 'Periksa filter antrean.')
function paging(query: Input<'tickets'>) {
  return {
    take: Number(query.limit ?? 20) + 1,
    ...(query.cursor && { cursor: { id: query.cursor }, skip: 1 }),
  }
}
function page<T extends { id: string }>(rows: T[], take: number) {
  const items = rows.slice(0, take - 1)
  return { items, nextCursor: rows.length === take ? items.at(-1)!.id : null }
}
const version = (req: AccessRequest, value: number) => req.res.set('ETag', '"' + value + '"')
@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Operations {
  constructor(
    @Inject(Database) private db: Database,
    @Inject(CLOCK) private now: () => Date,
  ) {}
  @Endpoint('dailyReport')
  report(@Query() raw: unknown) {
    const query = operationRoutes.dailyReport.input.safeParse(raw)
    if (!query.success) return fail(400, 'INVALID_INPUT', 'Pilih tanggal laporan yang valid.')
    return dailyReport(this.db, query.data.date)
  }
  @Endpoint('staffOrders')
  async list(@Req() req: AccessRequest, @Query() raw: unknown) {
    const role = req.current.user!.role
    if (!cashier(role)) return denied()
    const parsed = operationRoutes.staffOrders.input.safeParse(raw)
    if (!parsed.success) return invalid()
    const { mode, status, date, number } = parsed.data
    const params = paging(parsed.data)
    const from = date ? midnight(date) : null
    const rows = await this.db.order.findMany({
      where: {
        mode,
        number: number ? { contains: number } : undefined,
        slotId: from === null ? undefined : { gte: new Date(from), lt: new Date(from + 86400000) },
        fulfillmentStatus: status ?? { notIn: ['COMPLETED', 'CANCELLED'] },
      },
      ...params,
      include: queue,
      // Work comes in cooking order. Finished orders come newest first.
      orderBy: status === 'COMPLETED' || status === 'CANCELLED'
        ? [{ createdAt: 'desc' }, { id: 'desc' }]
        : [{ prepStartAt: 'asc' }, { id: 'asc' }],
    })
    const now = this.now()
    return page(
      rows.map((row) => display(row, role, now)),
      params.take,
    )
  }
  @Endpoint('staffOrder')
  async detail(@Req() req: AccessRequest, @Param('id') id: string) {
    const role = req.current.user!.role
    if (!cashier(role)) return denied()
    const row = await this.db.order.findFirst({
      where: { id },
      include: { ...queue, contact: true },
    })
    if (!row) return missing()
    version(req, row.version)
    const contact = row.contact
    return {
      ...display(row, role, this.now()),
      courier: row.ticket?.courier ?? undefined,
      kitchenNote: row.ticket?.kitchenNote ?? undefined,
      contact: contact
        ? {
            name: contact.name,
            phone: contact.phone,
            address: contact.address ?? undefined,
            note: contact.note ?? undefined,
          }
        : undefined,
    }
  }
  @Endpoint('tickets')
  async tickets(@Req() req: AccessRequest, @Query() raw: unknown) {
    const role = req.current.user!.role
    if (!kitchen(role)) return denied()
    const parsed = operationRoutes.tickets.input.safeParse(raw)
    if (!parsed.success) return invalid()
    const params = paging(parsed.data)
    const rows = await this.db.order.findMany({
      where: { ticket: { closedAt: null } },
      ...params,
      include: {
        items,
        ticket: { select: { id: true, kitchenNote: true } },
        payment: { select: { status: true } },
      },
      orderBy: [{ prepStartAt: 'asc' }, { id: 'asc' }],
    })
    return page(
      rows.map((row) => ({
        id: row.id,
        number: row.number,
        mode: row.mode,
        fulfillmentStatus: row.fulfillmentStatus,
        version: row.version,
        ticketId: row.ticket!.id,
        kitchenNote: row.ticket!.kitchenNote ?? undefined,
        prepStartAt: row.prepStartAt.toISOString(),
        startsAt: row.slotId.toISOString(),
        endsAt: new Date(row.slotId.getTime() + 3600000).toISOString(),
        items: lines(row.items),
        onHold: row.payment?.status !== 'PAID',
        actions: actions(row, row.payment!.status, 'KITCHEN'),
      })),
      params.take,
    )
  }
  @Endpoint('transition')
  async change(@Req() req: AccessRequest, @Param('id') id: string, @Body() body: Input<'transition'>) {
    const { action } = body
    const result = await this.db.$transaction(async (tx) => {
      await lockMembership(tx)
      await lockInventory(tx)
      const session = await tx.session.findFirst({
        where: {
          id: req.current.id,
          staff: true,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          user: { active: true },
        },
        select: { user: { select: { id: true, role: true } } },
      })
      if (!session?.user) return unauthorized()
      const { id: actor, role } = session.user
      if (!permitted(role, action)) return denied()
      const order = await tx.order.findUnique({
        where: { id },
        include: { payment: { include: { primary: true } }, ticket: true },
      })
      if (!order || (role === 'KITCHEN' && !order.ticket)) return missing()
      const fresh = await claimKey(tx, req, 'transition', id, { id, ...body })
      if (!fresh)
        return {
          id,
          version: order.version,
          fulfillmentStatus: order.fulfillmentStatus,
          ticketId: order.ticket?.id,
        }
      match(req, order.version)
      const payment = order.payment!
      if (!actions(order, payment.status, role).includes(action) || payment.primary?.status !== 'settlement')
        return fail(
          409,
          'INVALID_TRANSITION',
          'Tahap pesanan atau status pembayaran telah berubah. Muat ulang antrean.',
        )
      const now = this.now(),
        fulfillmentStatus = nextStatus[action]
      let ticketId = order.ticket?.id
      if (body.action === 'ACCEPT') {
        await allocate(tx, order, now)
        const ticket = await tx.kitchenTicket.create({
          data: { orderId: id, acceptedAt: now, kitchenNote: body.kitchenNote },
        })
        ticketId = ticket.id
      } else if (body.action === 'DISPATCH') {
        await tx.kitchenTicket.update({ where: { orderId: id }, data: { courier: body.courier } })
      }
      if (fulfillmentStatus === 'CANCELLED') {
        await tx.refund.create({
          data: {
            attemptId: payment.primary.id,
            amount: payment.amount,
            createdAt: now,
            requestedBy: actor,
            reason: 'ORDER_CANCELLED',
          },
        })
      }
      await transition(
        tx,
        id,
        now,
        action,
        fulfillmentStatus === 'CANCELLED' ? 'REFUND_PENDING' : 'PAID',
        fulfillmentStatus,
        undefined,
        actor,
      )
      await audit(tx, req.requestId, 'ORDER_' + action, actor, id, 'reason' in body ? body.reason : action)
      return { id, version: order.version + 1, fulfillmentStatus, ticketId }
    })
    version(req, result.version)
    return result
  }
}
