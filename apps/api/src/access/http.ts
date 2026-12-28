import {
  applyDecorators, Catch, HttpCode, HttpException, Inject, Injectable, RequestMapping,
  RequestMethod, SetMetadata, type ArgumentsHost, type CallHandler, type ExceptionFilter,
  type ExecutionContext, type NestInterceptor, type INestApplication,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { randomUUID } from 'node:crypto'
import { json, type Request, type Response, type NextFunction } from 'express'
import { map } from 'rxjs'
import { z } from 'zod'
import type { Config } from '../config.js'
import { Database } from '../database.js'
import type { Prisma, Role } from '../generated/prisma/client.js'
import { routes, type Definition, type Operation } from './contracts.js'
import { digest, randomToken } from './credentials.js'

export const CONFIG = Symbol('config')
const operation = Symbol('operation')
export function Endpoint(name: Operation) {
  const { path, method, status } = routes[name]
  return applyDecorators(SetMetadata(operation, name), HttpCode(status), RequestMapping({ path, method: RequestMethod[method] }))
}

type Field = { path: string, message: string }
export function fail(status: number, code: string, message: string, fields: Field[] = []): never {
  throw new HttpException({ code, message, fields }, status)
}
export const unauthorized = (): never => fail(401, 'SESSION_REQUIRED', 'Silakan masuk kembali.')
export const denied = (): never => fail(403, 'FORBIDDEN', 'Akses tidak diizinkan.')
export const missing = (): never => fail(404, 'NOT_FOUND', 'Data tidak ditemukan.')
export const badToken = (): never => fail(400, 'INVALID_TOKEN', 'Tautan tidak berlaku atau data tidak cocok.')
export const badLogin = (): never => fail(401, 'INVALID_LOGIN', 'Data untuk masuk tidak cocok.')

@Catch()
export class AccessErrors implements ExceptionFilter {
  catch(error: unknown, context: ArgumentsHost) {
    const res = context.switchToHttp().getResponse<Response>()
    const status = error instanceof HttpException ? error.getStatus() : 503
    const body = error instanceof HttpException ? error.getResponse() : null
    if (status === 503) res.set('Retry-After', '5')
    res.status(status).json({
      requestId: res.locals.requestId,
      ...(body && typeof body === 'object' && 'code' in body ? body :
        { code: 'UNAVAILABLE', message: 'Layanan belum tersedia. Coba lagi nanti.', fields: [] }),
    })
  }
}

const invalid = (res: Response, status: number, code: string, message: string) =>
  res.status(status).json({ requestId: res.locals.requestId, code, message, fields: [] })

export function accessHttp(app: INestApplication, config: Config) {
  // Staging exposes only Caddy and Vercel only its own proxy. Trust exactly one reverse proxy for client IP and TLS.
  if (config.apiHost) app.getHttpAdapter().getInstance().set('trust proxy', 1)
  const parse = json({ limit: '16kb', inflate: false })
  app.use('/api/v1', (req: Request, res: Response, next: NextFunction) => {
    res.locals.requestId = randomUUID()
    res.set({ 'Cache-Control': 'no-store', 'X-Request-Id': res.locals.requestId, 'X-Content-Type-Options': 'nosniff' })
    res.vary('Origin')
    if (config.apiHost && (!req.secure || req.headers.host !== config.apiHost))
      return invalid(res, 403, 'FORBIDDEN', 'Gunakan alamat API resmi.')
    const allowed = config.webOrigin
    if (req.headers.origin === allowed) {
      res.set({ 'Access-Control-Allow-Origin': allowed, 'Access-Control-Allow-Credentials': 'true', 'Access-Control-Expose-Headers': 'Location, Retry-After, ETag' })
      if (req.method === 'OPTIONS') {
        res.set({
          'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token, If-Match, Idempotency-Key',
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE',
        })
        return res.sendStatus(204)
      }
    }
    parse(req, res, err => {
      if (!err) return next()
      return invalid(res, err.status === 413 ? 413 : 400, 'INVALID_BODY', 'Periksa ukuran dan format isian.')
    })
  })
}

const sessionView = {
  id: true, staff: true, expiresAt: true, userId: true, reauthenticatedAt: true,
  user: { select: { role: true, active: true, verifiedAt: true } },
} as const
type Current = Prisma.SessionGetPayload<{ select: typeof sessionView }>
export interface AccessRequest extends Request {
  current: Current
  requestId: string
  raw: string
  res: Response
}

function cookieName(staff: boolean) {
  return staff ? '__Host-bara-staff' : '__Host-bara-shop'
}
function getToken(req: Request, staff: boolean) {
  const prefix = cookieName(staff) + '='
  const cookie = (req.headers.cookie ?? '').split(';').map(s => s.trim()).find(s => s.startsWith(prefix))
  const raw = cookie?.slice(prefix.length)
  return raw && /^[A-Za-z0-9_-]{43}$/.test(raw) ? raw : ''
}
const options = { path: '/', sameSite: 'lax', secure: true, httpOnly: true } as const

export async function newSession(tx: Prisma.TransactionClient, staff: boolean, userId?: string) {
  const raw = randomToken()
  const hours = staff ? 8 : userId ? 720 : 168
  const expiresAt = new Date(Date.now() + hours * 3600_000)
  const current = await tx.session.create({
    data: { userId, staff, tokenHash: digest(raw), expiresAt }, select: sessionView,
  })
  return { current, raw }
}
export function attach(req: AccessRequest, value: { current: Current, raw: string }) {
  const { current, raw } = value
  req.res.cookie(cookieName(current.staff), raw, { ...options, expires: current.expiresAt })
  return describe(current, raw)
}
export function describe(s: Current, raw: string) {
  return {
    actor: { role: s.user?.role ?? (s.staff ? 'ANONYMOUS' : 'GUEST'), id: s.userId ?? undefined },
    csrfToken: digest('csrf:' + raw), expiresAt: s.expiresAt.toISOString(),
  }
}

export async function revoke(tx: Prisma.TransactionClient, id: string) {
  const changed = await tx.session.updateMany({
    where: { id, revokedAt: null, expiresAt: { gt: new Date() } }, data: { revokedAt: new Date() },
  })
  if (!changed.count) unauthorized()
}

export async function logout(db: Database, req: AccessRequest) {
  const s = req.current
  await db.$transaction(async tx => {
    await revoke(tx, s.id)
    if (s.userId) await audit(tx, req.requestId, 'LOGOUT', s.userId)
  })
  req.res.clearCookie(cookieName(s.staff), options)
}

export function audit(tx: Prisma.TransactionClient, requestId: string, action: string, actorId?: string, targetId?: string, reason = action) {
  return tx.auditLog.create({ data: { requestId, action, actorId, targetId, reason } })
}

export function isStaff(role: Role) {
  return role !== 'CUSTOMER'
}

// One local API process. Counters expire together and do not store emails or raw cookies.
@Injectable()
export class AccessBoundary implements NestInterceptor {
  private readonly counts = new Map<string, number>()
  private end = Date.now() + 60_000

  constructor(@Inject(Database) private db: Database, @Inject(CONFIG) private config: Config,
    @Inject(Reflector) private reflector: Reflector) {}

  private limit(req: AccessRequest, key: string, max: number) {
    if (this.end <= Date.now()) {
      this.counts.clear()
      this.end = Date.now() + 60_000
    }
    const count = (this.counts.get(key) ?? 0) + 1
    this.counts.set(key, count)
    if (count > max) {
      req.res.set('Retry-After', String(Math.ceil((this.end - Date.now()) / 1000)))
      fail(429, 'RATE_LIMIT', 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.')
    }
  }

  async intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest<AccessRequest>()
    const name = this.reflector.get<Operation>(operation, context.getHandler())
    const route: Definition = routes[name]
    const staff = route.path.startsWith('/staff/')
    req.requestId = req.res.locals.requestId
    if (name === 'midtrans') {
      this.limit(req, 'webhook:' + req.ip, 240)
      if (!req.is('application/json')) fail(415, 'JSON_REQUIRED', 'Gunakan JSON.')
      const parsed = routes.midtrans.input.safeParse(req.body)
      if (!parsed.success) return fail(400, 'INVALID_INPUT', 'Notifikasi tidak valid.')
      req.body = parsed.data
      return next.handle().pipe(map(data => routes.midtrans.output.parse(data)))
    }
    // Browsers omit Origin on same-origin reads. Responses to other sites stay unreadable without CORS headers.
    const sameSite = this.config.vercel && req.method === 'GET' && [undefined, 'same-origin'].includes(req.get('Sec-Fetch-Site'))
    if (req.headers.origin === undefined ? !route.public && !sameSite : req.headers.origin !== this.config.webOrigin) denied()
    this.limit(req, 'ip:' + req.ip, 240)
    const validated = () => next.handle().pipe(map(data => route.output?.parse(data)))
    if (route.public && route.method === 'GET') return validated()
    if (route.limited) this.limit(req, name + ':ip:' + req.ip, 30)
    const raw = getToken(req, staff)
    const current = raw ? await this.db.session.findFirst({
      where: { tokenHash: digest(raw), staff, revokedAt: null, expiresAt: { gt: new Date() } }, select: sessionView,
    }) : null
    if (!current || (current.user && (!current.user.active || !current.user.verifiedAt || isStaff(current.user.role) !== staff))) {
      if (route.path === '/session' || route.path === '/staff/session') {
        Object.assign(req, await newSession(this.db, staff))
        attach(req, req)
      } else unauthorized()
    } else Object.assign(req, { current, raw })

    const user = req.current.user
    if (route.auth && !user) unauthorized()
    if (route.auth === 'ADMIN' && user?.role !== 'ADMIN' && user?.role !== 'OWNER') denied()
    if (route.auth === 'OWNER' && user?.role !== 'OWNER') denied()
    if (route.method !== 'GET') {
      if (req.get('X-CSRF-Token') !== digest('csrf:' + req.raw)) denied()
      if (name === 'createOrder' || name === 'cancelOrder') this.limit(req, name + ':session:' + req.current.id, 30)
      if (route.limited) this.limit(req, name + ':session:' + req.current.id, 10)
      if (route.input && !req.is('application/json')) fail(415, 'JSON_REQUIRED', 'Gunakan JSON.')
      const parsed = (route.input ?? z.undefined()).safeParse(req.body)
      if (!parsed.success) {
        const fields = parsed.error.issues.map(item => ({
          path: item.path.join('.'), message: 'Periksa isian ini.',
        }))
        fail(400, 'INVALID_INPUT', 'Periksa kembali isianmu.', fields)
      }
      req.body = parsed.data
      if (route.limited && req.body?.email) this.limit(req, name + ':email:' + digest(req.body.email), 10)
    }
    return validated()
  }
}
