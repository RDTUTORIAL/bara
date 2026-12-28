import { Controller, Get, Inject, NotFoundException, Param, Res } from '@nestjs/common'
import { AwsClient } from 'aws4fetch'
import type { Response } from 'express'
import { randomUUID } from 'node:crypto'
import { access, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { CONFIG, fail, type AccessRequest } from './access/http.js'
import type { Config } from './config.js'

const maxBytes = 10 * 1024 * 1024
const sizes = { full: 1600, small: 640, thumb: 256 }
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const fileName = new RegExp('^' + uuid + '-(?:full|small|thumb)\\.webp$')
const badImage = (): never => fail(422, 'INVALID_IMAGE', 'Foto tidak bisa dibaca. Gunakan JPG, PNG atau WebP.')

async function read(req: AccessRequest) {
  const tooLarge = () => fail(413, 'IMAGE_TOO_LARGE', 'Ukuran foto maksimal 10 MB.')
  if (Number(req.headers['content-length']) > maxBytes) tooLarge()
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    if (length > maxBytes) tooLarge()
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

// Re-encoding drops camera metadata and anything that is not pixels. The site spins every pizza,
// so a photo without transparency is cropped to the circle that the plate occupies.
export async function prepare(bytes: Buffer) {
  if (!bytes.length) badImage()
  const limits = { limitInputPixels: 50_000_000, failOn: 'error' } as const
  const { format, width, height } = await sharp(bytes, limits).metadata().catch(badImage)
  if (!['jpeg', 'png', 'webp'].includes(format)) badImage()
  const side = Math.min(width, height)
  if (side < 600) fail(422, 'IMAGE_TOO_SMALL', 'Foto terlalu kecil. Sisi terpendek minimal 600 piksel.')
  try {
    const cutout = !(await sharp(bytes, limits).stats()).isOpaque
    const full = Math.min(sizes.full, cutout ? Math.max(width, height) : side)
    let image = sharp(bytes, limits).rotate()
    if (cutout) image = image.resize(full, full, { fit: 'contain', background: '#0000' })
    else {
      const r = full / 2
      const circle = Buffer.from(`<svg width="${full}" height="${full}"><circle cx="${r}" cy="${r}" r="${r}"/></svg>`)
      image = image.resize(full, full, { fit: 'cover' }).composite([{ input: circle, blend: 'dest-in' }])
    }
    const master = await image.png().toBuffer()
    return await Promise.all(
      Object.entries(sizes).map(async ([name, size]) => ({
        name,
        body: await sharp(master).resize(Math.min(size, full)).webp({ quality: 82 }).toBuffer(),
      })),
    )
  } catch {
    return badImage()
  }
}

export class Media {
  private client?: AwsClient
  constructor(
    private config: Config,
    private transport: typeof fetch = fetch,
  ) {
    const { r2 } = config
    if (r2)
      this.client = new AwsClient({
        accessKeyId: r2.accessKeyId, secretAccessKey: r2.secretAccessKey, service: 's3', region: 'auto',
      })
  }

  // R2 pictures get their public address. Local ones stay relative to the API.
  reference(id: string) {
    return (this.config.r2?.publicUrl ?? '') + '/media/' + id
  }

  private async r2(method: string, file: string, body?: Buffer) {
    const { endpoint, bucket } = this.config.r2!
    const request = await this.client!.sign(endpoint + '/' + bucket + '/media/' + file, {
      method,
      ...(body && {
        body: new Uint8Array(body),
        headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
      }),
    })
    return this.transport(request, { signal: AbortSignal.timeout(20000) })
  }

  // Some Indonesian networks block r2.dev, so the site can hand out pictures itself.
  async fetch(file: string) {
    if (!this.client) return
    const found = await this.r2('GET', file)
    if (found.ok) return Buffer.from(await found.arrayBuffer())
    await found.body?.cancel()
    if (found.status === 404) throw new NotFoundException()
    throw new Error('R2 ' + found.status)
  }

  async exists(id: string) {
    const file = id + '-full.webp'
    if (this.client) return (await this.r2('HEAD', file)).ok
    return access(join(this.config.mediaDir, file)).then(() => true, () => false)
  }

  async upload(req: AccessRequest) {
    const files = await prepare(await read(req))
    const id = randomUUID()
    try {
      if (!this.client) await mkdir(this.config.mediaDir, { recursive: true, mode: 0o700 })
      await Promise.all(
        files.map(async ({ name, body }) => {
          const file = id + '-' + name + '.webp'
          if (!this.client) return writeFile(join(this.config.mediaDir, file), body, { flag: 'wx', mode: 0o600 })
          const saved = await this.r2('PUT', file, body)
          if (!saved.ok) throw new Error('R2 ' + saved.status)
        }),
      )
    } catch {
      console.error('BARA gagal menyimpan foto. Periksa R2 atau izin direktori media.')
      fail(502, 'IMAGE_NOT_SAVED', 'Foto belum tersimpan. Coba unggah lagi.')
    }
    return { id, url: this.reference(id) }
  }
}

// Vercel's CDN keeps each picture after the first read. File names are random and carry no private data.
@Controller('media')
export class MediaFiles {
  constructor(@Inject(CONFIG) private config: Config, @Inject(Media) private media: Media) {}

  @Get(':file')
  async read(@Param('file') file: string, @Res() res: Response) {
    if (!fileName.test(file)) throw new NotFoundException()
    const stored = await this.media.fetch(file)
    res.set({ 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'cross-origin', 'CDN-Cache-Control': 'max-age=31536000' })
    if (stored) return res.type('image/webp').send(stored)
    res.type('image/webp').sendFile(file, { root: this.config.mediaDir, dotfiles: 'allow' }, (error) => {
      if (error && !res.headersSent) res.removeHeader('CDN-Cache-Control'), res.set('Cache-Control', 'no-store').status(404).end()
    })
  }
}
