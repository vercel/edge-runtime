import '..'

const runtime: string = globalThis.EdgeRuntime
const fetchEvent: typeof FetchEvent = globalThis.FetchEvent
const pattern: typeof URLPattern = globalThis.URLPattern

globalThis.addEventListener('fetch', function handleFetch(event) {
  globalThis.removeEventListener('fetch', handleFetch)
  event.respondWith(new Response(event.request.url))
})
