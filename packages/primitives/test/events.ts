import {
  Event as EdgeEvent,
  EventTarget as Target,
  FetchEvent,
  PromiseRejectionEvent,
} from '..'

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

const target: Target = new Target()
const ready: EdgeEvent = new EdgeEvent('ready')
target.dispatchEvent(ready)
target.dispatchEvent(fetchEvent)
const nativeTarget: EventTarget = new Target()
const inferred: InstanceType<typeof Target> = nativeTarget
class CustomTarget extends Target {}
new CustomTarget().dispatchEvent(rejection)

const mapped = new Target<
  { ready: import('event-target-shim').Event<'ready'> },
  'strict'
>()
mapped.addEventListener('ready', (event) => {
  const name: 'ready' = event.type
})
