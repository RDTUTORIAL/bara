import { createCipheriv, createDecipheriv } from 'node:crypto'
import { Secret, TOTP } from 'otpauth'
import { argon2, createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export const randomToken = () => randomBytes(32).toString('base64url')
export const digest = (value: string) => createHash('sha256').update(value).digest('base64url')

function derive(password: string, nonce: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    argon2('argon2id', { message: password, nonce, memory: 19456, passes: 2, parallelism: 1, tagLength: 32 },
      (err, key) => err ? reject(err) : resolve(key))
  })
}

const prefix = '$argon2id$v=19$m=19456,t=2,p=1$'
export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await derive(password, salt)
  return prefix + salt.toString('base64url') + '$' + key.toString('base64url')
}

export async function matches(password: string, hash?: string | null) {
  // Spend the same password-hashing work on unknown logins.
  const [salt, expected] = hash?.startsWith(prefix) ? hash.slice(prefix.length).split('$') : []
  const actual = await derive(password, salt ? Buffer.from(salt, 'base64url') : randomBytes(16))
  const saved = Buffer.from(expected ?? '', 'base64url')
  return saved.length === actual.length && timingSafeEqual(actual, saved)
}

export function createFactor(key: Buffer, email: string) {
  const secret = new Secret({ size: 20 }).base32
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  cipher.setAAD(Buffer.from(email))
  const ciphertext = Buffer.concat([cipher.update(secret), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString('base64url')
}

export function factorSecret(key: Buffer, email: string, encrypted: string) {
  const data = Buffer.from(encrypted, 'base64url')
  const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12))
  cipher.setAAD(Buffer.from(email))
  cipher.setAuthTag(data.subarray(12, 28))
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString()
}

export function verifyFactor(key: Buffer, email: string, encrypted: string, code: string) {
  const secret = factorSecret(key, email, encrypted)
  const timestamp = Date.now()
  const delta = new TOTP({ secret }).validate({ token: code, timestamp, window: 1 })
  return delta === null ? null : Math.floor(timestamp / 30000) + delta
}
