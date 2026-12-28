import {
  Controller,
  Inject,
  Param,
  Req,
  Res,
  UseFilters,
  UseInterceptors,
  type OnModuleDestroy,
} from '@nestjs/common'
import type { Response } from 'express'
import { Client } from 'pg'
import { z } from 'zod'
import type { Config } from './config.js'
import { Database } from './database.js'
import { orderHint } from './access/contracts.js'
import {
  AccessBoundary,
  AccessErrors,
  CONFIG,
  Endpoint,
  denied,
  fail,
  missing,
  type AccessRequest,
} from './access/http.js'
import { visible } from './orders/receipt.js'

type Subscriber = { session: string; notify: (id: string) => void; close: () => void }
const heartbeatMs = 10000

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class OrderEvents implements OnModuleDestroy {
  private readonly subscribers = new Set<Subscriber>()
  private connection?: Promise<Client>
  private timer?: NodeJS.Timeout

  constructor(
    @Inject(Database) private db: Database,
    @Inject(CONFIG) private config: Config,
  ) {}

  // One dedicated connection per process, independent of Prisma's transaction pool.
  // A lost LISTEN terminates all streams. Reconnecting clients reload from REST.
  private async listen() {
    const client = new Client({
      application_name: 'bara-orders',
      connectionString: this.config.databaseUrl,
      connectionTimeoutMillis: 2500,
      query_timeout: 3000,
    })
    let disconnected = false
    const disconnect = () => {
      if (disconnected || !this.connection) return
      disconnected = true
      this.connection = undefined
      clearInterval(this.timer)
      for (const sub of this.subscribers) sub.close()
      void client.end().catch(() => {})
    }
    client.once('end', disconnect)
    client.on('error', disconnect)
    client.on('notification', ({ payload }) => {
      if (payload && z.uuid().safeParse(payload).success)
        for (const sub of this.subscribers) sub.notify(payload)
    })
    try {
      await client.connect()
      await client.query('LISTEN bara_orders')
      this.timer = setInterval(() => {
        void client.query('SELECT 1').catch(disconnect)
      }, heartbeatMs)
      this.timer.unref()
      return client
    } catch (e) {
      disconnect()
      throw e
    }
  }

  async onModuleDestroy() {
    clearInterval(this.timer)
    for (const sub of this.subscribers) sub.close()
    const connection = this.connection
    this.connection = undefined
    if (connection) await connection.then((client) => client.end()).catch(() => {})
  }

  @Endpoint('orderEvents')
  async receipt(@Req() req: AccessRequest, @Res() res: Response, @Param('id') id: string) {
    if (
      !z.uuid().safeParse(id).success ||
      !(await this.db.order.findFirst({
        where: { id, ...visible(req.current) },
        select: { id: true },
      }))
    )
      return missing()
    await this.subscribe(req, res, id)
  }
  @Endpoint('staffEvents')
  staff(@Req() req: AccessRequest, @Res() res: Response) {
    return this.subscribe(req, res)
  }
  private async subscribe(req: AccessRequest, res: Response, orderId?: string) {
    if (req.method !== 'GET') return denied()
    if (this.config.vercel) return fail(503, 'UNAVAILABLE', 'Pembaruan langsung tidak tersedia. Muat data secara berkala.')
    const session = req.current
    const connection = (this.connection ??= this.listen())
    await connection
    if (res.destroyed) return
    if (this.connection !== connection) return fail(503, 'UNAVAILABLE', 'Sambungkan ulang.')
    if (
      this.subscribers.size >= 500 ||
      [...this.subscribers].filter((s) => s.session === session.id).length >= 8
    )
      return fail(429, 'STREAM_LIMIT', 'Terlalu banyak layar aktif.')
    let closed = false
    let pending = 0
    let queue = Promise.resolve()
    const close = () => {
      if (closed) return
      closed = true
      clearInterval(timer)
      this.subscribers.delete(sub)
      res.end()
    }
    const send = async (id?: string) => {
      if (closed) return
      let data = 'event: heartbeat\ndata: {}\n\n'
      if (id || orderId) {
        const row = await this.db.order.findFirst({
          where: { id: id ?? orderId, ...(orderId ? visible(session) : {}) },
          select: {
            number: true,
            version: true,
            fulfillmentStatus: true,
            ticket: { select: { closedAt: true } },
            history: { orderBy: { version: 'desc' }, take: 1, select: { previous: true } },
          },
        })
        if (!row) return orderId ? close() : undefined
        if (session.user?.role === 'KITCHEN') {
          if (!row.ticket) return
          if (row.ticket.closedAt && ['COMPLETED', 'CANCELLED'].includes(row.history[0]?.previous ?? ''))
            return
        } else if (session.staff && row.fulfillmentStatus === 'AWAITING_PAYMENT') return
        if (id) {
          const hint = orderHint.parse({ number: row.number, version: row.version })
          data = 'event: order.updated\ndata: ' + JSON.stringify(hint) + '\n\n'
        }
      }
      // Check membership after the order read, which can block behind another transaction.
      // Use one predicate and do not yield again before writing the authorized frame.
      const current = await this.db.session.findFirst({
        where: {
          id: session.id,
          userId: session.userId,
          staff: session.staff,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          ...(session.user && { user: { role: session.user.role, active: true, verifiedAt: { not: null } } }),
          ...(orderId && !session.userId && { grants: { some: { orderId } } }),
        },
        select: { id: true },
      })
      if (!current || (!closed && !res.write(data))) close()
    }
    const enqueue = (id?: string) => {
      if (pending >= 32) return close()
      pending++
      queue = queue
        .then(() => send(id))
        .catch(close)
        .finally(() => {
          pending--
        })
    }
    const sub: Subscriber = {
      session: session.id,
      close,
      notify: (id) => {
        if (!orderId || orderId === id) enqueue(id)
      },
    }
    const timer = setInterval(() => enqueue(), heartbeatMs)
    this.subscribers.add(sub)
    res.once('close', close)
    res.set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' })
    res.write(': connected\n\n')
  }
}
