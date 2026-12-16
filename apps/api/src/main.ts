import { createApp } from './app.js'
import { readConfig } from './config.js'

async function start() {
  const config = readConfig(process.env)
  const app = await createApp(config)
  app.enableShutdownHooks()
  await app.listen(config.port, '127.0.0.1')
  console.log('BARA API berjalan di', await app.getUrl())
}

start().catch(() => {
  console.error('BARA API gagal dimulai. Periksa konfigurasi lokal dan port API.')
  process.exitCode = 1
})
