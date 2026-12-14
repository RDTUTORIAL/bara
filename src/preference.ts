import { useSyncExternalStore } from 'react'

// Subscribe to live OS changes so an already-mounted canvas can give way to the photo.
const query = window.matchMedia('(prefers-reduced-motion: reduce)')
const snapshot = () => query.matches
const subscribe = (update: () => void) => {
  query.addEventListener('change', update)
  return () => query.removeEventListener('change', update)
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, snapshot)
}
