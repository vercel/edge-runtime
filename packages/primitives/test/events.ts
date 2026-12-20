import type { Event as ShimEvent } from 'event-target-shim'
import {
  Event as EdgeEvent,
  EventTarget as Target,
  FetchEvent,
  PromiseRejectionEvent,
} from '..'

const fetchEvent = new FetchEvent(new Request('https://example.org/'))
class TaggedRequest extends Request {
  readonly tag = 'ready'
}
const tagged = new FetchEvent(new TaggedRequest('https://example.org/'))
const tag: 'ready' = tagged.request.tag
const plain: FetchEvent = tagged
// @ts-expect-error A plain request has no tag.
fetchEvent.request.tag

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

const mapped = new Target<{ ready: ShimEvent<'ready'> }, 'strict'>()
mapped.addEventListener('ready', (event) => {
  const name: 'ready' = event.type
})

class MappedTarget<M extends Record<string, ShimEvent>> extends Target<M> {}
class StrictTarget<M extends Record<string, ShimEvent>> extends Target<
  M,
  'strict'
> {}

type ReadyMap = { ready: ShimEvent<'ready'> }
new MappedTarget<ReadyMap>().addEventListener('ready', (event) => {
  const name: 'ready' = event.type
})
const strict = new StrictTarget<ReadyMap>()
strict.addEventListener('ready', (event) => {
  const name: 'ready' = event.type
})
// @ts-expect-error strict targets only accept listeners for known events
strict.addEventListener('other', () => {})
