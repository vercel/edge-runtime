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

test('FetchEvent retains the response or promise passed to respondWith', async () => {
  const { FetchEvent, Request, Response } = new EdgeVM().context
  const request = new Request('https://example.org/')
  const response = new Response('ok', { status: 201 })
  for (const value of [response, Promise.resolve(response)]) {
    const event = new FetchEvent(request)
    expect(event.response).toBeNull()
    event.respondWith(value)
    expect(event.response).toBe<typeof event.response>(value)
    expect(await event.response).toBe(response)
  }
})

test('waitUntil tracks promises that resolve to values until they settle', async () => {
  const { FetchEvent, Request } = new EdgeVM().context
  const event = new FetchEvent(new Request('https://example.org/'))
  const task = Promise.resolve(42)
  event.waitUntil(task)
  expect(event.awaiting.has(task)).toBe(true)
  await expect(Promise.all(event.awaiting)).resolves.toEqual([42])
  expect(event.awaiting.size).toBe(0)
})
