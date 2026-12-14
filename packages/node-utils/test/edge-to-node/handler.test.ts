import type { TestServer } from '../test-utils/run-test-server'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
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

let server: TestServer | undefined

afterEach(() => {
  const closing = server?.close()
  server = undefined
  return closing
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

it.each(['before piping', 'after the first chunk'])(
  'cancels the response body when the client disconnects %s',
  async (when) => {
    let notify!: () => void
    const cancelled = new Promise<void>((resolve) => {
      notify = resolve
    })
    const body = new Edge.ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([42]))
      },
      cancel: notify,
    })
    const handler = transformToNode(() => new Edge.Response(body))
    server = await runTestServer({
      handler(req, res) {
        if (when === 'before piping') {
          res.once('close', () => handler(req, res))
          res.destroy()
          return
        }
        return handler(req, res)
      },
    })

    if (when === 'before piping') {
      await expect(server.fetch('/')).rejects.toThrow()
    } else {
      const response = await server.fetch('/')
      const reader = response.body!.getReader()
      expect((await reader.read()).value).toEqual(new Uint8Array([42]))
      await reader.cancel()
    }
    await cancelled
    // Cancellation runs before pipeTo finishes releasing the reader.
    await new Promise<void>((resolve) => setImmediate(resolve))
    expect(body.locked).toBe(false)
  },
)

it('releases the response body when close interrupts a pending write', async () => {
  const cancel = jest.fn()
  const body = new Edge.ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([42]))
    },
    cancel,
  })
  const request = new IncomingMessage(new Socket())
  request.method = 'GET'
  const response = new ServerResponse(request)
  const write = jest.spyOn(response, 'write').mockReturnValue(false)

  transformToNode(() => new Edge.Response(body))(request, response)
  await new Promise<void>((resolve) => setImmediate(resolve))
  expect(write).toHaveBeenCalledTimes(1)
  expect(body.locked).toBe(true)

  response.destroyed = true
  response.emit('close')
  await new Promise<void>((resolve) => setImmediate(resolve))
  expect(cancel).toHaveBeenCalledTimes(1)
  expect(body.locked).toBe(false)
})

it('applies backpressure while response writes are corked', async () => {
  const chunks = 8
  let produced = 0
  let producedWhileCorked = 0
  let neededDrain = false
  let chunkSize = 0
  server = await runTestServer({
    async handler(req, res) {
      chunkSize = res.writableHighWaterMark
      const body = new Edge.ReadableStream({
        pull(controller) {
          controller.enqueue(new Uint8Array(chunkSize).fill(produced++))
          if (produced === chunks) controller.close()
        },
      })

      // Hold the first write until the stream has run its pending pulls.
      res.cork()
      transformToNode(() => new Edge.Response(body))(req, res)
      await new Promise<void>((resolve) => setImmediate(resolve))
      producedWhileCorked = produced
      neededDrain = 'writableNeedDrain' in res && res.writableNeedDrain === true
      res.uncork()
    },
  })

  const response = await server.fetch('/')
  const bytes = new Uint8Array(await response.arrayBuffer())
  expect(neededDrain).toBe(true)
  expect(producedWhileCorked).toBeLessThan(chunks)
  expect(bytes.byteLength).toBe(chunks * chunkSize)
  expect(bytes.every((byte, i) => byte === Math.floor(i / chunkSize))).toBe(
    true,
  )
})

it('terminates the response when the body fails after a chunk', async () => {
  let fail!: () => void
  const body = new Edge.ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([42]))
      fail = () => controller.error(new Error('stream failed'))
    },
  })
  server = await runTestServer({
    handler: transformToNode(() => new Edge.Response(body)),
  })

  const response = await server.fetch('/')
  const reader = response.body!.getReader()
  expect((await reader.read()).value).toEqual(new Uint8Array([42]))
  fail()
  await expect(reader.read()).rejects.toThrow()
  expect(body.locked).toBe(false)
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
