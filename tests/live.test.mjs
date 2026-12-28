import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watchOrders } from '../src/live.ts'

const flush = () => new Promise((resolve) => setImmediate(resolve))
function setup(t, read, ...address) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const streams = []
  class Stream extends EventTarget {
    constructor(url, options) {
      super()
      assert.equal(url, '/events')
      assert.equal(options.withCredentials, true)
      streams.push(this)
    }
    close() {
      this.closed = true
    }
    update(version) {
      this.dispatchEvent(
        new MessageEvent('order.updated', { data: JSON.stringify({ number: 'B1', version }) }),
      )
    }
  }
  const globals = {
    document: new EventTarget(),
    window: Object.assign(new EventTarget(), { setTimeout }),
    EventSource: Stream,
  }
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  Object.assign(globalThis, globals)
  const states = []
  const results = []
  const stop = watchOrders(
    address.length ? address[0] : '/events',
    read,
    (rows) => {
      results.push(rows)
      return rows
    },
    () => results.push(null),
    (state) => states.push(state),
  )
  t.after(() => {
    stop()
    for (const key of Object.keys(globals)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key])
      else delete globalThis[key]
    }
  })
  return { streams, states, results, stop }
}

test('open and newer hints serialize reads, ignore stale hints and discard late results', async (t) => {
  const reads = []
  const {
    streams: [stream],
    results,
    stop,
  } = setup(t, () => new Promise((r) => reads.push(r)))
  stream.dispatchEvent(new Event('open'))
  stream.update(2)
  assert.equal(reads.length, 1)
  reads[0]([])
  await flush()
  assert.equal(reads.length, 2)
  reads[1]([{ number: 'B1', version: 3 }])
  await flush()
  stream.update(2)
  stream.update(3)
  assert.equal(reads.length, 2)
  stream.update(4)
  assert.equal(reads.length, 3)
  stop()
  reads[2]([])
  await flush()
  assert.ok(stream.closed)
  assert.equal(results.length, 2)
})

test('heartbeat timeout falls back, reopens and refreshes on focus', async (t) => {
  const { streams, states, results } = setup(t, async () => [])
  const emit = (type) => streams.at(-1).dispatchEvent(new Event(type))
  emit('open')
  await flush()
  const live = states.at(-1)
  t.mock.timers.tick(10000)
  emit('heartbeat')
  t.mock.timers.tick(16000)
  assert.ok(!streams[0].closed)
  t.mock.timers.tick(10000)
  assert.ok(streams[0].closed)
  assert.notEqual(states.at(-1), live)
  await flush()
  const count = results.length
  t.mock.timers.tick(10000)
  await flush()
  assert.equal(results.length, count + 1)
  assert.equal(streams.length, 2)
  emit('open')
  await flush()
  assert.equal(states.at(-1), live)
  window.dispatchEvent(new Event('focus'))
  await flush()
  assert.equal(results.length, count + 3)
})

test('failed reads hide data and fallback backs off to one minute until recovery', async (t) => {
  let offline = false
  const { streams, states, results } = setup(t, async () => {
    if (offline) throw new Error('offline')
    return []
  })
  streams[0].dispatchEvent(new Event('open'))
  await flush()
  offline = true
  streams[0].dispatchEvent(new Event('error'))
  for (const ms of [10000, 20000, 40000, 60000, 60000]) {
    const count = results.length
    t.mock.timers.tick(ms - 1)
    await flush()
    assert.equal(results.length, count)
    t.mock.timers.tick(1)
    streams.at(-1).dispatchEvent(new Event('error'))
    await flush()
    assert.equal(results.length, count + 1)
    assert.equal(results.at(-1), null)
    assert.notEqual(states.at(-1), 'Terhubung langsung')
  }
  offline = false
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(results.at(-1), null)
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  await flush()
  assert.deepEqual(results.at(-1), [])
})

test('going offline closes the stream and coming back immediately resyncs', async (t) => {
  const { streams, states, results } = setup(t, async () => [])
  streams[0].dispatchEvent(new Event('open'))
  await flush()
  window.dispatchEvent(new Event('offline'))
  assert.ok(streams[0].closed)
  assert.equal(states.at(-1), 'Koneksi terputus')
  const count = results.length
  window.dispatchEvent(new Event('online'))
  await flush()
  assert.equal(streams.length, 2)
  assert.equal(results.length, count + 1)
})

test('without a stream address the timer keeps reading at a steady pace', async (t) => {
  let reads = 0
  const { streams, states } = setup(t, async () => [{ number: 'B1', version: ++reads }], undefined)
  await flush()
  for (let i = 0; i < 4; i++) {
    t.mock.timers.tick(10_000)
    await flush()
  }
  assert.equal(reads, 5)
  assert.equal(streams.length, 0)
  assert.equal(states.at(-1), 'Pembaruan berkala')
})
