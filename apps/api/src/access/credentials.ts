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
