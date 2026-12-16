import { PaymentWorker } from './payments/worker.js'
import { Database } from './database.js'
import { expireOrders } from './orders/inventory.js'
import { createApp } from './app.js'
import { readConfig } from './config.js'

async function start() {
  const config = readConfig(process.env)
  const app = await createApp(config)
  app.enableShutdownHooks()
  await app.listen(config.port, config.mode === 'staging' ? '0.0.0.0' : '127.0.0.1')
  const db = app.get(Database)
  const worker = app.get(PaymentWorker)
  const check = () => worker.tick().catch(() => console.error('Pemeriksaan pembayaran akan diulang.'))
  void check()
  setInterval(check,5000).unref()
  const sweep = () => expireOrders(db, new Date()).catch(() => console.error('Pemeriksaan tenggat pesanan akan diulang.'))
  void sweep()
  setInterval(sweep, 10000).unref()
  console.log('BARA API berjalan di', await app.getUrl())
}

start().catch(() => {
  console.error('BARA API gagal dimulai. Periksa konfigurasi dan port API.')
  process.exitCode = 1
})
