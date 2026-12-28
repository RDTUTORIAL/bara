type Version = { number: string; version: number }
const interval = 10_000
const fallback = 'Pembaruan berkala'

// Events only invalidate a snapshot. REST owns permissions, deadlines and actions.
export function watchOrders<T>(
  url: string | undefined,
  read: () => Promise<T>,
  apply: (data: T) => Version[],
  fail: (error: unknown) => void,
  label: (text: string) => void,
) {
  let source: EventSource | undefined
  let watchdog: number
  let timer: number
  let delay = interval
  let stopped = false
  let pending = false
  let queued = false
  let connected = false
  let versions = new Map<string, number>()

  function schedule() {
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (document.hidden) return
      // Without a stream the timer is the only source, so it keeps its pace.
      if (url) delay = Math.min(delay * 2, 60_000)
      if (!source) connect()
      void refresh()
    }, delay)
  }

  async function refresh() {
    if (stopped || document.hidden) return
    if (pending) {
      queued = true
      return
    }
    queued = false
    pending = true
    clearTimeout(timer)
    const opened = connected && source
    try {
      const data = await read()
      if (stopped) return
      versions = new Map(apply(data).map((row) => [row.number, row.version]))
      if (opened && opened === source) {
        label('Terhubung langsung')
        delay = interval
      } else if (!source) label(fallback)
    } catch (error) {
      if (stopped) return
      fail(error)
      label('Mencoba lagi…')
    } finally {
      pending = false
      if (!stopped) {
        if (queued && !document.hidden) {
          void refresh()
        } else {
          schedule()
        }
      }
    }
  }

  function disconnect() {
    clearTimeout(watchdog)
    source?.close()
    source = undefined
    if (connected) {
      delay = interval
      if (!pending) schedule()
    }
    connected = false
    label(fallback)
  }

  function offline() {
    disconnect()
    label('Koneksi terputus')
  }

  function connect() {
    if (!url || document.hidden || stopped) return
    let stream: EventSource
    try {
      stream = new EventSource(url, { withCredentials: true })
    } catch {
      label(fallback)
      return
    }
    source = stream
    function heartbeat() {
      if (source !== stream) return
      clearTimeout(watchdog)
      watchdog = window.setTimeout(disconnect, 25_000)
    }
    heartbeat()
    stream.addEventListener('heartbeat', heartbeat)
    stream.addEventListener('open', () => {
      if (source !== stream) return
      connected = true
      heartbeat()
      void refresh()
    })
    stream.addEventListener('error', () => {
      if (source === stream) disconnect()
    })
    stream.addEventListener('order.updated', (event) => {
      if (source !== stream) return
      try {
        const hint = JSON.parse(event.data)
        if (typeof hint?.number !== 'string' || !Number.isSafeInteger(hint.version)) return
        if (hint.version > (versions.get(hint.number) ?? -1)) void refresh()
      } catch {
        // Ignore malformed hints. The next scheduled read still reconciles the view.
      }
    })
  }

  function resume() {
    if (!source) connect()
    void refresh()
  }
  label('Menyambungkan…')
  resume()
  window.addEventListener('offline', offline)
  window.addEventListener('online', resume)
  window.addEventListener('focus', resume)
  window.addEventListener('pageshow', resume)
  document.addEventListener('visibilitychange', resume)
  return () => {
    stopped = true
    clearTimeout(timer)
    clearTimeout(watchdog)
    source?.close()
    source = undefined
    window.removeEventListener('offline', offline)
    window.removeEventListener('online', resume)
    window.removeEventListener('focus', resume)
    window.removeEventListener('pageshow', resume)
    document.removeEventListener('visibilitychange', resume)
  }
}
