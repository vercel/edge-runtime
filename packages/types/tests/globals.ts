import '..'

const runtime: string = globalThis.EdgeRuntime
const fetchEvent: typeof FetchEvent = globalThis.FetchEvent
const pattern: typeof URLPattern = globalThis.URLPattern

globalThis.addEventListener('fetch', function handleFetch(event) {
  globalThis.removeEventListener('fetch', handleFetch)
  event.respondWith(new Response(event.request.url))
})

declare const instance: InstanceType<typeof FetchEvent>
const event: FetchEvent = instance
const request: Request = event.request
// @ts-expect-error the request must keep its type in both libraries
const invalid: number = event.request
