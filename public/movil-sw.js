/* SST Móvil: abre sin conexión. Nunca guarda sesiones ni respuestas privadas. */
const CACHE = 'sst-movil-v1'
const PUBLIC_DATA = ['/api/v1/riesgos', '/api/v1/normas', '/api/novedades']

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('sst-movil-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(request, response.clone())
    return response
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true })
    if (saved) return saved
    throw error
  }
}
async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const saved = await cache.match(request)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate' || PUBLIC_DATA.includes(url.pathname)) event.respondWith(networkFirst(request))
  else if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/brand/')) event.respondWith(cacheFirst(request))
})
