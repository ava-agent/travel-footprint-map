/* Injected at build time from a closed set of public assets, never from browser requests. */
const prefix = "travel-atlas-public-"
const version = "__VERSION__"
const paths = __PUBLIC_FILES__
const cacheKey = prefix + version

async function download() {
  const cache = await caches.open(cacheKey)
  try {
    await cache.addAll(paths.map(path => new Request(path, { credentials: "omit", cache: "reload" })))
  } catch (error) {
    await caches.delete(cacheKey)
    throw error
  }
}

async function complete() {
  if (!await caches.has(cacheKey)) return false
  const entries = await (await caches.open(cacheKey)).keys()
  const urls = new Set(entries.map(request => request.url))
  return urls.size === paths.length && paths.every(path => urls.has(self.location.origin + path))
}

self.addEventListener("install", event => event.waitUntil(download()))

// Chromium may reuse a still-controlling worker after unregister/register.
// Only the worker owns the manifest, never accept URLs from a client.
self.addEventListener("message", event => {
  const [port] = event.ports
  if (!port || !["atlas:check", "atlas:repair"].includes(event.data)) return
  event.waitUntil((async () => {
    try {
      if (event.data === "atlas:repair" && !await complete()) await download()
      port.postMessage(await complete())
    } catch {
      port.postMessage(false)
    }
  })())
})

// A new worker waits until tabs using the previous bundle have closed.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheKey)
    await Promise.all(old.map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener("fetch", event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("authorization")) return
  const home = request.mode === "navigate" && (url.pathname === "/" || url.pathname === "/index.html")
  if (!home && (url.search || !paths.includes(url.pathname))) return
  // The app parses the public route ID. The query is never part of a cache lookup or write.
  event.respondWith((async () => {
    const stored = await caches.match(home ? "/" : url.pathname, { cacheName: cacheKey })
    return stored ?? fetch(request)
  })())
})
