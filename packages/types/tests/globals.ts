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

const route: URLPattern = new URLPattern({ pathname: '/:id' })
const matches: boolean = route.test(request.url)
// @ts-expect-error URLPattern expects a string or a URLPatternInit object
route.test(42)
// @ts-expect-error constructor must not degrade to any without Node types
new URLPattern(42)
