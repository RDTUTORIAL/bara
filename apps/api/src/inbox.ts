import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readConfig } from './config.js'

const { mailDir, mode } = readConfig(process.env)
if (mode === 'test' || !process.stdout.isTTY) {
  console.error('Kotak surat hanya bisa dibuka di terminal lokal interaktif.')
  process.exitCode = 1
} else {
  const names = await readdir(mailDir).catch(() => [])
  const letters = await Promise.all(
    names
      .filter((name) => name.endsWith('.json'))
      .map(async (name) => JSON.parse(await readFile(join(mailDir, name), 'utf8'))),
  )
  if (!letters.length) console.log('Belum ada surat.')
  for (const letter of letters.sort((a, b) => a.created - b.created).slice(-10)) {
    const factorOnly = mode === 'staging' && process.argv[2] === '--factor'
    if (!factorOnly) console.log(new Date(letter.created).toLocaleString('id-ID'), letter.email, letter.url)
    if (letter.secret && (mode === 'development' || factorOnly))
      console.log(letter.email, 'Kunci penyiapan autentikator TOTP', letter.secret)
  }
}
