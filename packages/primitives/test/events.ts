import { FetchEvent, PromiseRejectionEvent } from '..'

const fetchEvent = new FetchEvent(new Request('https://example.org/'))
const response = Promise.resolve(new Response())
fetchEvent.respondWith(response)
fetchEvent.waitUntil(response)
const pending: typeof fetchEvent.response = response
const event: Event = fetchEvent

const rejection = new PromiseRejectionEvent('unhandledrejection', {
  promise: response,
})
rejection.preventDefault()
const promise: Promise<unknown> = rejection.promise
const reason: unknown = rejection.reason
