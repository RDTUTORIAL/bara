import { Midtrans } from '../payments/midtrans.js'
import { Body, Controller, Inject, Param, Query, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import type { Prisma } from '../generated/prisma/client.js'
import { Database } from '../database.js'
import { CLOCK } from '../catalog/controller.js'
import type { Input } from '../access/contracts.js'
import { digest, randomToken } from '../access/credentials.js'
import { requestKey, orderQuery } from '../access/order-contracts.js'
import {
  badToken,
  denied,
  AccessBoundary,
  AccessErrors,
  type AccessRequest,
  Endpoint,
  fail,
  missing,
  unauthorized,
} from '../access/http.js'
import { create, normalize } from './create.js'
import { closeOrder, expireOrders, lockInventory } from './inventory.js'
import { overview, summary, receipt, visible } from './receipt.js'
type Tx = Prisma.TransactionClient

export async function lockSession(tx: Tx, sessionId: string) {
  await tx.$queryRaw`SELECT id FROM sessions WHERE id=${sessionId} FOR UPDATE`
  if (
    !(await tx.session.findFirst({
      where: { id: sessionId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true },
    }))
  )
    unauthorized()
}
const reused = () =>
  fail(409, 'KEY_REUSED', 'Permintaan sudah digunakan dengan isian berbeda. Periksa pesananmu.')

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Orders {
  constructor(
    @Inject(Database) private db: Database,
    @Inject(Midtrans) private gateway: Midtrans,
    @Inject(CLOCK) private now: () => Date,
  ) {}

  @Endpoint('orders')
  async list(@Req() req: AccessRequest, @Query() query: unknown) {
    const parsed = orderQuery.safeParse(query)
    if (!parsed.success) return fail(400, 'INVALID_INPUT', 'Periksa filter pesanan.')
    const { limit, cursor, quoteId } = parsed.data
    const take = Number(limit ?? 20)
    await expireOrders(this.db, this.now())
    return this.db.$transaction(
      async (tx) => {
        const scope = visible(req.current, Boolean(quoteId))
        const after = cursor
          ? await tx.order.findFirst({
              where: { id: cursor, ...scope, quoteId },
              select: { id: true, createdAt: true },
            })
          : null
        if (cursor && !after) return missing()
        const rows = await tx.order.findMany({
          where: {
            quoteId,
            AND: [
              scope,
              ...(after
                ? [
                    {
                      OR: [
                        { createdAt: { lt: after.createdAt } },
                        { createdAt: after.createdAt, id: { lt: after.id } },
                      ],
                    },
                  ]
                : []),
            ],
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: take + 1,
          include: overview,
        })
        return {
          items: rows.slice(0, take).map(summary),
          nextCursor: rows.length > take ? rows[take - 1].id : null,
        }
      },
      { isolationLevel: 'RepeatableRead' },
    )
  }

  @Endpoint('shareOrder')
  share(@Req() req: AccessRequest, @Param('id') orderId: string) {
    return this.db.$transaction(async (tx) => {
      await lockSession(tx, req.current.id)
      const original = await tx.guestAccess.findFirst({
        where: { sessionId: req.current.id, orderId, readOnly: false, order: { userId: null } },
      })
      if (!original) return missing()
      const token = randomToken()
      const expiresAt = new Date(this.now().getTime() + 600000)
      const data = { tokenHash: digest(token), expiresAt, consumedAt: null }
      await tx.accessLink.upsert({ where: { orderId }, create: { orderId, ...data }, update: data })
      return { token, expiresAt: expiresAt.toISOString() }
    })
  }

  @Endpoint('guestAccess')
  redeem(@Req() req: AccessRequest, @Body() { token }: Input<'guestAccess'>) {
    if (req.current.userId) return denied()
    return this.db.$transaction(async (tx) => {
      const sessionId = req.current.id
      await lockSession(tx, sessionId)
      const now = this.now()
      const [link] = await tx.accessLink.updateManyAndReturn({
        where: { tokenHash: digest(token), expiresAt: { gt: now }, consumedAt: null },
        data: { consumedAt: now },
        select: { orderId: true },
      })
      if (!link) return badToken()
      const { orderId } = link
      await tx.guestAccess.upsert({
        where: { sessionId_orderId: { sessionId, orderId } },
        create: { sessionId, orderId, readOnly: true },
        update: {},
      })
      return { id: orderId }
    })
  }

  // A history read can miss an uncommitted checkout. Serialize recovery with creation:
  // either the order already exists, or this quote can never create one again.
  @Endpoint('resolveOrder')
  resolve(@Req() req: AccessRequest, @Param('id') quoteId: string) {
    return this.db.$transaction(async (tx) => {
      await lockInventory(tx)
      await lockSession(tx, req.current.id)
      const order = await tx.order.findFirst({
        where: { quoteId, ...visible(req.current, true) },
        select: { id: true },
      })
      if (order) return { orderId: order.id }
      const quote = await tx.quote.updateMany({
        where: { id: quoteId, sessionId: req.current.id, order: null },
        data: { expiresAt: new Date(0) },
      })
      if (!quote.count) return missing()
      return { orderId: null }
    })
  }

  @Endpoint('order')
  async get(@Req() req: AccessRequest, @Param('id') id: string) {
    await expireOrders(this.db, this.now())
    const now = this.now()
    const result = await this.db.$transaction(
      (tx) => receipt(tx, req.current, id, this.gateway.merchant, now),
      {
        isolationLevel: 'RepeatableRead',
      },
    )
    // Refresh after returning from Snap. Never read a status from redirect parameters.
    if (!result.readOnly && this.gateway.merchant && result.paymentStatus === 'PENDING') {
      await this.db.payment.updateMany({
        where: {
          orderId: id,
          merchantId: this.gateway.merchant,
          sessionState: 'OPEN',
          leaseId: null,
          nextCheckAt: { gt: now },
          OR: [{ lastCheckAt: null }, { lastCheckAt: { lt: new Date(now.getTime() - 15000) } }],
        },
        data: { nextCheckAt: now },
      })
    }
    return result
  }

  @Endpoint('createOrder')
  async create(@Req() req: AccessRequest, @Body() raw: Input<'createOrder'>) {
    const data = normalize(raw)
    const result = await this.write(req, 'createOrder', data, async (tx, now, fingerprint) => {
      const previous = await tx.order.findFirst({
        where: { quoteId: data.quoteId, ...visible(req.current, true) },
        select: {
          id: true,
          requests: { where: { operation: 'createOrder' }, take: 1, select: { fingerprint: true } },
        },
      })
      if (previous) {
        if (previous.requests[0]?.fingerprint !== fingerprint) reused()
        return previous.id
      }
      return create(tx, req.current, now, data, this.gateway.merchant)
    })
    req.res.set('Location', '/api/v1/orders/' + result.id)
    return result
  }

  @Endpoint('cancelOrder')
  cancel(@Req() req: AccessRequest, @Param('id') id: string, @Body() data: Input<'cancelOrder'>) {
    return this.write(req, 'cancelOrder', { id, ...data }, async (tx, now) => {
      const order = await tx.order.findFirst({
        where: { id, ...visible(req.current, true) },
        include: { payment: true },
      })
      if (!order) return missing()
      if (
        order.fulfillmentStatus !== 'AWAITING_PAYMENT' ||
        order.payment?.status !== 'PENDING' ||
        order.payment.payBy <= now
      )
        fail(409, 'ORDER_CHANGED', 'Pesanan sudah berubah. Periksa kembali buktinya.')
      await closeOrder(tx, id, now, req.current.userId ? 'CUSTOMER' : 'GUEST')
      return id
    })
  }

  private async write(
    req: AccessRequest,
    operation: 'createOrder' | 'cancelOrder',
    input: object,
    run: (tx: Tx, now: Date, fingerprint: string) => Promise<string>,
  ) {
    const parsed = requestKey.safeParse(req.get('Idempotency-Key'))
    if (!parsed.success) return fail(400, 'INVALID_KEY', 'Kunci permintaan tidak valid.')
    const scope = { sessionId: req.current.id, operation, key: parsed.data }
    const fingerprint = digest(JSON.stringify(input))
    await expireOrders(this.db, this.now())
    return this.db.$transaction(async (tx) => {
      const [lock] = await tx.$queryRaw<
        { ok: boolean }[]
      >`SELECT pg_try_advisory_xact_lock(240218,hashtext(${JSON.stringify(scope)})) AS ok`
      if (!lock.ok) {
        req.res.set('Retry-After', '1')
        fail(202, 'PROCESSING', 'Permintaan sedang diproses.')
      }
      await lockInventory(tx)
      await lockSession(tx, req.current.id)
      const prior = await tx.requestKey.findUnique({ where: { sessionId_operation_key: scope } })
      if (prior) {
        if (prior.fingerprint !== fingerprint) reused()
        if (
          !(await tx.order.findFirst({
            where: { id: prior.orderId, ...visible(req.current, true) },
            select: { id: true },
          }))
        )
          return missing()
        return receipt(tx, req.current, prior.orderId, this.gateway.merchant, this.now())
      }
      const orderId = await run(tx, this.now(), fingerprint)
      await tx.requestKey.create({ data: { ...scope, orderId, fingerprint } })
      return receipt(tx, req.current, orderId, this.gateway.merchant, this.now())
    })
  }
}
