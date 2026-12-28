import { waitUntil } from '@vercel/functions'
import { createHash, timingSafeEqual } from 'node:crypto'
import { finished } from 'node:stream/promises'
import type { Request, RequestHandler, Response } from 'express'
import { createApp } from './app.js'
import { readConfig } from './config.js'
import { Database } from './database.js'
import { expireOrders } from './orders/inventory.js'
import { PaymentWorker } from './payments/worker.js'

const pause = 20_000
let ready: ReturnType<typeof start> | undefined

async function start() {
  const app = await createApp(readConfig(process.env))
  await app.init()
  const db = app.get(Database)
  const worker = app.get(PaymentWorker)
  let last = 0
  return {
    serve: app.getHttpAdapter().getInstance() as RequestHandler,
    due: () => Date.now() - last > pause,
    async sweep() {
      last = Date.now()
      await expireOrders(db, new Date())
      await worker.tick()
    },
  }
}

function scheduled(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || secret.length < 32) return false
  const hash = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(hash(req.headers.authorization ?? ''), hash('Bearer ' + secret))
}

function reply(res: Response, status: number, code: string, message: string) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify({ code, message, fields: [] }))
}

// Vercel has no process that stays on. Deadlines and payment checks run after a
// response while people use the site, and from a schedule when nobody does.
export default async function handler(req: Request, res: Response) {
  let api: Awaited<ReturnType<typeof start>>
  try {
    api = await (ready ??= start())
  } catch {
    ready = undefined
    console.error('BARA API gagal dimulai. Periksa variabel lingkungan Vercel.')
    return reply(res, 503, 'UNAVAILABLE', 'Layanan belum siap. Coba lagi sebentar.')
  }
  if (req.url.split('?')[0] === '/api/cron') {
    if (!scheduled(req)) return reply(res, 401, 'UNAUTHORIZED', 'Akses tidak diizinkan.')
    try {
      await api.sweep()
      return reply(res, 200, 'OK', 'Pemeriksaan selesai.')
    } catch {
      console.error('Pemeriksaan terjadwal gagal dan akan diulang.')
      return reply(res, 500, 'FAILED', 'Pemeriksaan gagal.')
    }
  }
  if (req.url.startsWith('/api/v1/'))
    waitUntil(
      finished(res)
        .catch(() => {})
        .then(() => (req.method !== 'GET' || api.due() ? api.sweep() : undefined))
        .catch(() => console.error('Pemeriksaan pembayaran akan diulang.')),
    )
  api.serve(req, res, () => reply(res, 404, 'NOT_FOUND', 'Data tidak ditemukan.'))
}
