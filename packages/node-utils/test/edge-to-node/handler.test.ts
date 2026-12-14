import type { TestServer } from '../test-utils/run-test-server'
import { runInNewContext } from 'node:vm'
import { buildToNodeHandler } from '../../src/edge-to-node/handler'
import { runTestServer } from '../test-utils/run-test-server'
import { serializeResponse } from '../test-utils/serialize-response'
import * as Edge from '@edge-runtime/primitives'

function createDeferred() {
  let resolve, reject
  const promise = new Promise((_resolve, _reject) => {
    resolve = _resolve
    reject = _reject
  })
  return { promise, resolve, reject }
}

const transformToNode = buildToNodeHandler(
  {
    Headers: Edge.Headers,
    ReadableStream: Edge.ReadableStream,
    Request: Edge.Request,
    Uint8Array,
    FetchEvent: Edge.FetchEvent,
  },
  { defaultOrigin: 'http://example.com' },
)

let server: TestServer

afterEach(() => {
  return server.close()
})

it('turns null response into an empty request', async () => {
  server = await runTestServer({
    handler: transformToNode(() => null),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    headers: { 'content-length': '0' },
    status: 200,
    statusText: 'OK',
    text: '',
  })
})

it('returns an empty response', async () => {
  server = await runTestServer({
    handler: transformToNode(() => new Edge.Response(null)),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    headers: { 'content-length': '0' },
    status: 200,
    statusText: 'OK',
    text: '',
  })
})

it('can change response text and status', async () => {
  server = await runTestServer({
    handler: transformToNode(
      () => new Edge.Response(null, { status: 204, statusText: 'MY STATUS' }),
    ),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    status: 204,
    statusText: 'MY STATUS',
  })
})

it('returns a text response', async () => {
  server = await runTestServer({
    handler: transformToNode(() => new Edge.Response('OK')),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    headers: { 'content-type': 'text/plain;charset=UTF-8' },
    status: 200,
    statusText: 'OK',
    text: 'OK',
  })
})

it('handles an async response from another realm', async () => {
  const handler = runInNewContext(
    `async () => new Response('created', { status: 201 })`,
    { Response: Edge.Response },
  )
  server = await runTestServer({ handler: transformToNode(handler) })

  const response = await server.fetch('/')
  expect(response.status).toBe(201)
  expect(await response.text()).toBe('created')
})

it.each(['local', 'foreign'])(
  'returns a %s handler rejection to the server',
  async (realm) => {
    const handler =
      realm === 'local'
        ? async () => {
            throw new Error('handler failed')
          }
        : runInNewContext(`async () => { throw new Error('handler failed') }`)
    server = await runTestServer({ handler: transformToNode(handler) })

    const response = await server.fetch('/')
    expect(response.status).toBe(500)
    expect(await response.text()).toBe('Error: handler failed')
  },
)

it('returns a json response', async () => {
  const json = { works: 'just right' }
  server = await runTestServer({
    handler: transformToNode(() => Edge.Response.json(json)),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    headers: { 'content-type': 'application/json' },
    json,
    status: 200,
    statusText: 'OK',
  })
})

it('returns an async json response', async () => {
  const json = { works: 'just right' }
  server = await runTestServer({
    handler: transformToNode(() => Promise.resolve(Edge.Response.json(json))),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    headers: { 'content-type': 'application/json' },
    json,
    status: 200,
    statusText: 'OK',
  })
})

it('can configure response headers', async () => {
  server = await runTestServer({
    handler: transformToNode(() => {
      const response = new Edge.Response()
      response.headers.set('x-vercel-custom', '1')
      return response
    }),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    headers: { 'x-vercel-custom': '1' },
    status: 200,
  })
})

it('returns a streams of data', async () => {
  const data = ['lorem', 'ipsum', 'nec', 'mergitur']
  const encoder = new Edge.TextEncoder()
  server = await runTestServer({
    handler: transformToNode(
      () =>
        new Edge.Response(
          new Edge.ReadableStream({
            start(controller) {
              let rank = 0
              function write() {
                controller.enqueue(encoder.encode(data[rank++]))
                if (rank < data.length) {
                  setTimeout(write, 500)
                } else {
                  controller.close()
                }
              }
              write()
            },
          }),
        ),
    ),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    status: 200,
    text: data.join(''),
  })
})

it('returns a stream body', async () => {
  const encoder = new Edge.TextEncoder()
  const stream = new Edge.ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('hello'))
      setTimeout(() => {
        controller.enqueue(encoder.encode(' world'))
        controller.close()
      })
    },
  })

  server = await runTestServer({
    handler: transformToNode(() => new Edge.Response(stream, { status: 200 })),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    status: 200,
    statusText: 'OK',
    text: 'hello world',
  })
})

it('returns a buffer body', async () => {
  const text = 'blah'
  const encoder = new Edge.TextEncoder()
  server = await runTestServer({
    handler: transformToNode(() => {
      return new Edge.Response(encoder.encode(text), {
        status: 200,
      })
    }),
  })

  const response = await server.fetch('/')
  expect(await serializeResponse(response)).toMatchObject({
    status: 200,
    statusText: 'OK',
    text,
  })
})

it('consumes incoming request body', async () => {
  const body = 'hello world'
  server = await runTestServer({
    handler: transformToNode((req) => new Edge.Response(req.body)),
  })

  const response = await server.fetch('/', { method: 'POST', body })
  expect(await serializeResponse(response)).toMatchObject({
    status: 200,
    statusText: 'OK',
    text: body,
  })
})

it('consumes incoming headers', async () => {
  const headers = {
    'x-custom-header': 'foo',
    'x-another-header': 'bar',
  }
  server = await runTestServer({
    handler: transformToNode(
      (req) => new Edge.Response(null, { headers: req.headers }),
    ),
  })

  const response = await server.fetch('/', { headers })
  expect(await serializeResponse(response)).toMatchObject({
    status: 200,
    statusText: 'OK',
    headers,
  })
})

it('interacts with waitUntil', async () => {
  let emitted = false
  const deferred = createDeferred()
  server = await runTestServer({
    handler: transformToNode((_, { waitUntil }) => {
      waitUntil(
        new Promise((resolve) =>
          setTimeout(() => {
            emitted = true
            // @ts-expect-error
            deferred.resolve(Date.now())
            resolve()
          }, 1000),
        ),
      )
      return new Edge.Response('Hello world')
    }),
  })

  const start = Date.now()
  const response = await server.fetch('/')
  const end = (await deferred.promise) as number
  expect(emitted).toBe(true)
  expect(end - start).toBeGreaterThanOrEqual(1000)
  expect(response.status).toBe(200)
  expect(await response.text()).toBe('Hello world')
})
