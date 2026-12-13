import { EdgeVM } from '../../src'

test('fetch and rejection events expose the Event API', () => {
  const { Event, FetchEvent, PromiseRejectionEvent, Request } = new EdgeVM()
    .context
  const fetchEvent = new FetchEvent(new Request('https://example.org/'))
  expect(fetchEvent).toBeInstanceOf(Event)
  expect(fetchEvent.type).toBe('fetch')

  const promise = Promise.resolve()
  const reason = new Error('example')
  const rejection = new PromiseRejectionEvent('unhandledrejection', {
    promise,
    reason,
  })
  expect(rejection).toBeInstanceOf(Event)
  expect(rejection.promise).toBe(promise)
  expect(rejection.reason).toBe(reason)
  rejection.preventDefault()
  expect(rejection.defaultPrevented).toBe(true)
})
