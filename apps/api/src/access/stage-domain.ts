// Shared by Vite at build time and the API at startup.
export function stageDomain(value: string | undefined) {
  if (!value || value.length > 247 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value))
    throw new Error('Konfigurasi domain staging tidak valid.')
  return value
}
