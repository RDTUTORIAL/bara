import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
  createHash,
  timingSafeEqual,
} from 'node:crypto'
import type { Config } from '../config.js'

const snap = 'https://app.sandbox.midtrans.com'
const core = 'https://api.sandbox.midtrans.com/v2/'
export function rupiah(raw: string) {
  if (!/^\d{1,16}(?:\.0{1,2})?$/.test(raw)) return null
  const amount = BigInt(raw.split('.')[0])
  return amount > 0n && amount <= BigInt(Number.MAX_SAFE_INTEGER) ? amount : null
}
export function redirect(raw: unknown) {
  if (
    typeof raw !== 'string' ||
    !/^https:\/\/app\.sandbox\.midtrans\.com\/snap\/v[1-4]\/(?:vtweb|redirection)\/[a-zA-Z0-9_-]{12,160}$/.test(
      raw,
    )
  )
    throw new Error('Alamat Snap tidak valid.')
  return raw
}
export class Midtrans {
  private key: Buffer
  constructor(
    private config: Config,
    private transport: typeof fetch = fetch,
  ) {
    if (config.mode === 'test' && config.midtrans && transport === fetch)
      throw new Error('Tes perlu transport lokal.')
    this.key = Buffer.from(hkdfSync('sha256', config.factorKey, 'BARA', 'sandbox-snap-url', 32))
  }
  get merchant() {
    return this.config.midtrans?.merchantId
  }
  seal(reference: string, url: string) {
    const iv = randomBytes(12),
      cipher = createCipheriv('aes-256-gcm', this.key, iv)
    cipher.setAAD(Buffer.from(reference))
    const data = Buffer.concat([cipher.update(redirect(url)), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url')
  }
  unseal(reference: string, value: string) {
    const data = Buffer.from(value, 'base64url')
    const cipher = createDecipheriv('aes-256-gcm', this.key, data.subarray(0, 12))
    cipher.setAAD(Buffer.from(reference))
    cipher.setAuthTag(data.subarray(12, 28))
    return redirect(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString())
  }
  signed(order: string, code: string, amount: string, signature: string) {
    const secret = this.config.midtrans?.signatureSecret
    if (!secret || !/^[a-f0-9]{128}$/i.test(signature)) return false
    const expected = createHash('sha512')
      .update(order + code + amount + secret)
      .digest()
    return timingSafeEqual(expected, Buffer.from(signature, 'hex'))
  }
  private async send(url: string, method: 'POST' | 'GET', data?: object, extra?: Record<string, string>) {
    const credentials = this.config.midtrans
    if (!credentials) throw new Error('Sandbox nonaktif.')
    const response = await this.transport(url, {
      method,
      headers: {
        Authorization: 'Basic ' + Buffer.from(credentials.serverKey + ':').toString('base64'),
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...extra,
      },
      body: data ? JSON.stringify(data) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
    })
    if (response.status === 404 && method === 'GET') return null
    if (!response.ok) throw new Error('Midtrans belum memberi hasil.')
    const json: unknown = await response.json()
    if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error('Balasan tidak valid.')
    if (method === 'GET' && 'status_code' in json && json.status_code === '404') return null
    return json as Record<string, unknown>
  }
  async open(orderId: string, reference: string, amount: bigint, now: Date, payBy: Date) {
    // Round down both limits so a delayed opening cannot extend the order.
    const duration = Math.floor((payBy.getTime() - now.getTime()) / 60000)
    if (duration < 1) throw new Error('Batas pembayaran terlalu dekat.')
    const start_time =
      new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 19).replace('T', ' ') + ' +0700'
    const expiry = { unit: 'minute', duration }
    const response = await this.send(snap + '/snap/v1/transactions', 'POST', {
      transaction_details: { order_id: reference, gross_amount: Number(amount) },
      enabled_payments: ['other_qris', 'bca_va', 'bni_va', 'bri_va'],
      expiry: { ...expiry, start_time },
      page_expiry: expiry,
      callbacks: { finish: this.config.webOrigin + '/pesanan/' + orderId },
    }, this.config.vercel ? { 'X-Override-Notification': this.config.webOrigin + '/api/v1/webhooks/midtrans' } : undefined)
    return redirect(response?.redirect_url)
  }
  status(id: string) {
    return this.send(core + encodeURIComponent(id) + '/status', 'GET')
  }
  close(id: string, operation: 'cancel' | 'expire') {
    return this.send(core + encodeURIComponent(id) + '/' + operation, 'POST', {})
  }
  refund(id: string, key: string, amount: bigint) {
    return this.send(core + encodeURIComponent(id) + '/refund', 'POST', {
      refund_key: key,
      amount: Number(amount),
      reason: 'BARA sandbox full refund',
    })
  }
}
