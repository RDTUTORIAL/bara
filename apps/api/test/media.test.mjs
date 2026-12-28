import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import test from 'node:test'
import sharp from 'sharp'
import { Media, prepare } from '../dist/media.js'
import { readConfig } from '../dist/config.js'

const photo = (width, height, background = '#c33', format = 'jpeg') =>
  sharp({ create: { width, height, channels: 4, background } }).toFormat(format).toBuffer()
const corner = async (body) => (await sharp(body).ensureAlpha().extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer())[3]
const code = (expected) => (error) => error.getResponse().code === expected

test('photos become round WebP files in three sizes without camera metadata', async () => {
  const source = await sharp(await photo(1800, 1200)).withExif({ IFD0: { Copyright: 'secret-place' } }).jpeg().toBuffer()
  const files = await prepare(source)
  const meta = await Promise.all(files.map((f) => sharp(f.body).metadata()))
  assert.deepEqual(meta.map((m) => [m.format, m.width, m.height]), [['webp', 1200, 1200], ['webp', 640, 640], ['webp', 256, 256]])
  assert.equal(await corner(files[0].body), 0)
  assert.ok(meta.every((m) => !m.exif) && files.every((f) => !f.body.includes('secret-place')))
})

test('a cutout keeps its own outline', async () => {
  const cutout = await sharp({ create: { width: 900, height: 700, channels: 4, background: '#0000' } })
    .composite([{ input: await photo(890, 690, '#3c3', 'png') }]).png().toBuffer()
  const [full] = await prepare(cutout)
  const { width, height } = await sharp(full.body).metadata()
  assert.deepEqual([width, height], [900, 900])
})

test('unsafe, tiny and unreadable files are refused', async () => {
  await assert.rejects(prepare(await photo(599, 900)), code('IMAGE_TOO_SMALL'))
  await assert.rejects(prepare(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"/>')), code('INVALID_IMAGE'))
  await assert.rejects(prepare((await photo(900, 900)).subarray(0, 700)), code('INVALID_IMAGE'))
  await assert.rejects(prepare(Buffer.alloc(0)), code('INVALID_IMAGE'))
})

const r2 = {
  R2_ACCOUNT_ID: 'a'.repeat(32), R2_BUCKET: 'bara-media', R2_ACCESS_KEY_ID: 'b'.repeat(32),
  R2_SECRET_ACCESS_KEY: 'c'.repeat(64), R2_PUBLIC_URL: 'https://media.example.org/',
}
const local = {
  APP_ENV: 'development', PAYMENTS_MODE: 'disabled', BARA_FACTOR_KEY: 'd'.repeat(64),
  DATABASE_URL: 'postgresql://bara:x@127.0.0.1:54329/bara',
}

test('R2 receives signed immutable files and the public address is stored', async () => {
  const config = readConfig({ ...local, ...r2 })
  const calls = []
  let status = 200
  const media = new Media(config, async (request) => {
    calls.push(request)
    return new Response(null, { status })
  })
  const bytes = await photo(700, 700)
  const req = () => Object.assign(Readable.from([bytes]), { headers: {} })
  const { id, url } = await media.upload(req())
  assert.equal(url, 'https://media.example.org/media/' + id)
  assert.deepEqual(calls.map((c) => c.url).sort(), ['full', 'small', 'thumb'].map((s) =>
    'https://' + 'a'.repeat(32) + '.r2.cloudflarestorage.com/bara-media/media/' + id + '-' + s + '.webp'))
  for (const call of calls) {
    assert.equal(call.method, 'PUT')
    assert.match(call.headers.get('authorization'), /^AWS4-HMAC-SHA256 Credential=b{32}\/\d{8}\/auto\/s3\//)
    assert.match(call.headers.get('cache-control'), /immutable/)
  }
  assert.equal(await media.exists(id), true)
  status = 404
  assert.equal(await media.exists(id), false)
  await assert.rejects(media.fetch(id + '-full.webp'), (e) => e.getStatus() === 404)
  await assert.rejects(media.upload(req()), code('IMAGE_NOT_SAVED'))
  await assert.rejects(media.upload(Object.assign(Readable.from([]), { headers: { 'content-length': '99999999' } })), code('IMAGE_TOO_LARGE'))
})

test('incomplete R2 settings stop the API instead of losing photos', () => {
  assert.equal(readConfig(local).r2, undefined)
  for (const key of ['R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_PUBLIC_URL'])
    assert.throws(() => readConfig({ ...local, ...r2, [key]: '' }), /Konfigurasi/)
  assert.throws(() => readConfig({ ...local, ...r2, R2_PUBLIC_URL: 'http://media.example.org' }), /Konfigurasi/)
})

test('pictures stored in R2 are also readable from the site itself', async () => {
  const media = new Media(readConfig({ ...local, ...r2 }), async (request) => {
    assert.equal(request.method, 'GET')
    return new Response('picture')
  })
  assert.equal((await media.fetch('a.webp')).toString(), 'picture')
  assert.equal(await new Media(readConfig(local)).fetch('a.webp'), undefined)
})
