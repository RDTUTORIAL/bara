import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Input, Operation, Output } from '../apps/api/src/access/contracts'
import { endpoints } from './accessRoutes'

const domain = import.meta.env.VITE_STAGE_DOMAIN
export const wrongHost = !!domain && location.origin !== 'https://' + domain
export const localAccess = domain ? !wrongHost : location.hostname === '127.0.0.1' && import.meta.env.DEV
// Staff pages load without the shop around them. Links between the two sides reload the page.
export const staffSite = localAccess && /^\/staf(?:\/|$)/.test(location.pathname)
export const mailNotice = domain
  ? 'Cek email dan folder spam. Jika email memenuhi syarat, tautan sudah dikirim.'
  : 'Cek kotak surat lokal dengan npm run mail:local. Jika email memenuhi syarat, tautannya ada di sana.'
const sameOrigin = !!import.meta.env.VITE_SAME_ORIGIN
export const apiBase = domain
  ? 'https://' + (sameOrigin ? '' : 'api.') + domain + '/api/v1'
  : 'http://127.0.0.1:' + (import.meta.env.VITE_API_PORT || '3000') + '/api/v1'
// Vercel cannot hold a stream open, so pages there read the orders again on a timer.
export const orderStream = (path: string) => (sameOrigin ? undefined : apiBase + path)
function readGuestLink() {
  if (!localAccess || staffSite || location.pathname !== '/pesanan' || !location.hash.startsWith('#akses='))
    return
  const token = location.hash.slice(7)
  history.replaceState(history.state, '', location.pathname + location.search)
  return token
}
// Strip the fragment before the menu or the lazy page loads.
let firstLink = readGuestLink()
export function takeGuestLink() {
  const token = readGuestLink() ?? firstLink
  firstLink = undefined
  return token
}
const changes =
  localAccess && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('bara-access') : null

// A slow check must be allowed to finish or time out before the next tick.
export function watchSession(check: () => Promise<void>, interval = 5000) {
  let pending = false
  let stopped = false
  let reconnect = false
  function online() {
    if (pending) reconnect = true
    else void tick()
  }
  async function tick() {
    if (pending || stopped || document.hidden) return
    pending = true
    try {
      await check()
    } finally {
      pending = false
      if (reconnect) {
        reconnect = false
        void tick()
      }
    }
  }
  void tick()
  const timer = window.setInterval(tick, interval)
  changes?.addEventListener('message', tick)
  window.addEventListener('online', online)
  window.addEventListener('focus', tick)
  window.addEventListener('pageshow', tick)
  document.addEventListener('visibilitychange', tick)
  return () => {
    stopped = true
    clearInterval(timer)
    changes?.removeEventListener('message', tick)
    window.removeEventListener('online', online)
    window.removeEventListener('focus', tick)
    window.removeEventListener('pageshow', tick)
    document.removeEventListener('visibilitychange', tick)
  }
}

// Only a hint for the header label. The server decides access on every request.
const signedKey = 'bara-signed-in'
const signedListeners = new Set<() => void>()
function remember(signed: boolean) {
  try {
    if (signed) localStorage.setItem(signedKey, '1')
    else localStorage.removeItem(signedKey)
  } catch {
    // Private storage can be blocked. The header then keeps showing "Masuk".
  }
  signedListeners.forEach((update) => update())
}
export function useSignedIn() {
  return useSyncExternalStore(
    (update) => {
      signedListeners.add(update)
      window.addEventListener('storage', update)
      return () => {
        signedListeners.delete(update)
        window.removeEventListener('storage', update)
      }
    },
    () => {
      try {
        return localAccess && localStorage.getItem(signedKey) === '1'
      } catch {
        return false
      }
    },
  )
}

export type Session = Output<'session'>
export type Profile = Output<'me'>
export type Address = Output<'addAddress'>
export type Member = Output<'invite'>

export class AccessError extends Error {
  constructor(
    message: string,
    readonly code = '',
    readonly field = '',
    readonly status = 0,
  ) {
    super(message)
  }
}

export const requestKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')

export async function request<K extends Operation>(
  operation: K,
  data: Input<K>,
  session?: Session,
  id?: string,
  version?: number,
  key?: string,
): Promise<Output<K>> {
  const [method, pattern] = endpoints[operation]
  const url =
    apiBase +
    pattern.replace(/:(id|slug|code)/, encodeURIComponent(id ?? '')) +
    (method === 'GET' && data ? '?' + new URLSearchParams(data as Record<string, string>) : '')
  if (!localAccess) throw new AccessError('Akun tidak tersedia di situs demo.')
  const response = await fetch(url, {
    method,
    credentials: 'include',
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
    headers: {
      ...(method !== 'GET' && data !== undefined && { 'Content-Type': 'application/json' }),
      ...(session && method !== 'GET' && { 'X-CSRF-Token': session.csrfToken }),
      ...(key && { 'Idempotency-Key': key }),
      ...(version && { 'If-Match': '"' + version + '"' }),
    },
    body: method === 'GET' ? undefined : JSON.stringify(data),
  })
  const result = response.status === 204 ? undefined : await response.json()
  if (!response.ok || (response.status === 202 && result?.code === 'PROCESSING'))
    throw new AccessError(result.message, result.code, result.fields?.[0]?.path, response.status)
  if (
    ['login', 'logout', 'recover', 'verify', 'staffLogin', 'staffLogout', 'activate', 'changeStaff'].includes(
      operation,
    )
  ) {
    changes?.postMessage('refresh')
  }
  if (operation === 'session' || operation === 'login') remember(result.actor.role === 'CUSTOMER')
  return result
}

// Vercel accepts request bodies up to 4.5 MB, so shrink larger photos first. WebP keeps transparency.
async function compact(file: File): Promise<Blob> {
  const limit = 4_000_000
  if (file.size <= limit) return file
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  for (const side of [2000, 1600, 1200, 900]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.9))
    if (blob && blob.size <= limit) return blob
  }
  return file
}

// Photos go up as raw bytes. The server checks, resizes and re-encodes them.
export async function uploadPhoto(file: File, session?: Session): Promise<Output<'uploadImage'>> {
  if (!localAccess) throw new AccessError('Unggah foto tidak tersedia di situs demo.')
  const photo = await compact(file).catch(() => file)
  const response = await fetch(apiBase + endpoints.uploadImage[1], {
    method: 'POST',
    credentials: 'include',
    signal: AbortSignal.timeout(90000),
    headers: { 'Content-Type': photo.type, ...(session && { 'X-CSRF-Token': session.csrfToken }) },
    body: photo,
  })
  const result = await response.json()
  if (!response.ok) throw new AccessError(result.message, result.code, '', response.status)
  return result
}

export function useAccess() {
  const [session, setSession] = useState<Session>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const revision = useRef(0)
  const refresh = useCallback(async () => {
    const ticket = ++revision.current
    try {
      const current = await request(staffSite ? 'staffSession' : 'session', undefined)
      if (ticket === revision.current) {
        setSession((old) => (old?.csrfToken === current.csrfToken ? old : current))
        setError((old) => (old === 'Koneksi terputus. Coba lagi.' ? '' : old))
      }
    } catch {
      if (ticket !== revision.current) return
      setSession(undefined)
      setError('Koneksi terputus. Coba lagi.')
    }
  }, [])
  useEffect(() => {
    const stop = watchSession(refresh, staffSite ? 5000 : 30000)
    return () => {
      revision.current++
      stop()
    }
  }, [refresh])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    revision.current++
    try {
      await action()
    } catch (e) {
      if (e instanceof AccessError && ['SESSION_REQUIRED', 'FORBIDDEN'].includes(e.code)) await refresh()
      setError(e instanceof AccessError ? e.message : 'Tidak bisa terhubung. Periksa koneksi dan coba lagi.')
      if (e instanceof AccessError && e.field) {
        document.querySelector<HTMLElement>('[name="' + CSS.escape(e.field) + '"]')?.focus()
      }
    } finally {
      setBusy(false)
    }
  }
  function replace(next: Session) {
    revision.current++
    setSession(next)
  }
  return { session, busy, error, notice, setNotice, setError, refresh, replace, run }
}

export type Access = ReturnType<typeof useAccess>

// A link can open in a new tab or replace the fragment on a page already open.
export function useLetter() {
  const [letter, setLetter] = useState<{ kind: string; token: string }>()
  useEffect(() => {
    const read = () => {
      const match = /^#(verify|reset|invite)=([^&]*)/.exec(location.hash)
      if (!match) return
      history.replaceState(history.state, '', location.pathname + location.search)
      setLetter({ kind: match[1], token: match[2] })
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])
  return { letter, clear: () => setLetter(undefined) }
}
