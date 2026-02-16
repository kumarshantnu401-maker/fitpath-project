const CACHE_NAME = 'fitpath-v3'
const ASSETS = [
  'index.html',
  'tracking.html',
  'nutrition.html',
  'styles.css',
  'script.js',
  'tracking.js',
  'manifest.json'
]
self.addEventListener('install', e => {
  self.skipWaiting()
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  )
})
self.addEventListener('activate', e => {
  self.clients.claim()
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(k => (k !== CACHE_NAME ? caches.delete(k) : null)))
    )
  )
})
self.addEventListener('fetch', e => {
  const req = e.request
  const dest = req.destination
  const url = new URL(req.url)
  const cross = url.origin !== location.origin
  if (cross) {
    e.respondWith(fetch(req).catch(() => caches.match(req)))
    return
  }
  if (url.pathname.startsWith('/auth') || url.pathname.startsWith('/logs') || url.pathname.startsWith('/xp')) {
    e.respondWith(fetch(req).catch(() => caches.match(req)))
    return
  }
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(resp => {
        const clone = resp.clone()
        caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {})
        return resp
      }).catch(() => caches.match(req))
    )
    return
  }
  if (dest === 'style' || dest === 'script' || dest === 'font') {
    e.respondWith(
      caches.match(req).then(cached => {
        const net = fetch(req).then(resp => {
          const clone = resp.clone()
          caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {})
          return resp
        }).catch(() => cached)
        return cached || net
      })
    )
    return
  }
  e.respondWith(
    caches.match(req).then(cached => {
      const net = fetch(req).then(resp => {
        const clone = resp.clone()
        caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {})
        return resp
      }).catch(() => cached)
      return cached || net
    })
  )
})
