const CACHE = 'flip-tower-6d1b04c0b408'
const FILES = ["./","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png","icon-apple-180.png"]

self.addEventListener('install', (event) => {
  const fill = async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))
    await self.skipWaiting()
  }
  event.waitUntil(fill())
})

self.addEventListener('activate', (event) => {
  const tidy = async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith('flip-tower-') && name !== CACHE)
    await Promise.all(old.map((name) => caches.delete(name)))
  }
  event.waitUntil(tidy())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const answer = async () => {
    const cache = await caches.open(CACHE)
    const wanted = request.mode === 'navigate' ? './' : request
    return (await cache.match(wanted, { ignoreSearch: true, ignoreVary: true })) ?? fetch(request)
  }
  event.respondWith(answer())
})
