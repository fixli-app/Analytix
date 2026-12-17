const CACHE_NAME = 'meanstat-shell-v3-__REVISION__'
const PRECACHE_FILES = []
const CACHE_PREFIX = 'meanstat-shell-'
const BATCH_SIZE = 16

async function cacheMissingFiles(cache) {
  const cached = new Set((await cache.keys()).map((request) => request.url))
  const missing = PRECACHE_FILES.filter(
    ([path]) => !cached.has(new URL(path, self.location.origin).href),
  )
  for (let index = 0; index < missing.length; index += BATCH_SIZE) {
    await Promise.all(
      missing.slice(index, index + BATCH_SIZE).map(async ([path, expectedHash]) => {
        const response = await fetch(path, { cache: 'reload' })
        if (!response.ok) throw new Error(`Offline resource failed: ${path} (${response.status})`)
        const bytes = await response.clone().arrayBuffer()
        const digest = await crypto.subtle.digest('SHA-256', bytes)
        const actualHash = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('')
        if (actualHash !== expectedHash) throw new Error(`Offline resource changed: ${path}`)
        await cache.put(path, response)
      }),
    )
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (PRECACHE_FILES.length === 0) throw new Error('Offline asset manifest is missing.')
      try {
        const cache = await caches.open(CACHE_NAME)
        await cacheMissingFiles(cache)
      } catch (error) {
        await caches.delete(CACHE_NAME)
        throw error
      }
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'MEANSTAT_CHECK_OFFLINE' || !event.ports[0]) return
  const port = event.ports[0]
  event.waitUntil(
    (async () => {
      port.postMessage({ checking: true })
      try {
        const cache = await caches.open(CACHE_NAME)
        await cacheMissingFiles(cache)
        port.postMessage({ ready: true })
      } catch (error) {
        console.error('Offline files could not be cached:', error)
        port.postMessage({ ready: false })
      }
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true })
      return cached ?? fetch(request)
    })(),
  )
})
