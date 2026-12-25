import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import { Movil } from './Movil'
import './movil.css'

/** El service worker aún no controla la primera visita: se guarda aquí lo ya cargado y los datos públicos para abrir sin señal. */
async function prepareOffline() {
  const base = import.meta.env.BASE_URL
  await navigator.serviceWorker.register(`${base}movil-sw.js`, { scope: `${base}movil` })
  await navigator.serviceWorker.ready
  await Promise.allSettled([import('xlsx-js-style')]) // Para crear plantillas y Excel sin señal.
  const cache = await caches.open('sst-movil-v1') // Mismo nombre que en movil-sw.js.
  const loaded = performance.getEntriesByType('resource').map((entry) => new URL(entry.name)).filter((url) => url.origin === location.origin && /\/(assets|brand)\//.test(url.pathname)).map((url) => url.pathname)
  await Promise.allSettled([location.pathname, '/api/v1/riesgos', '/api/v1/normas', '/api/novedades', ...new Set(loaded)].map((path) => cache.add(path)))
}
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => void prepareOffline().catch(() => undefined))
void navigator.storage?.persist?.()
createRoot(document.getElementById('root')!).render(<StrictMode><Movil /></StrictMode>)
