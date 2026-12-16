import { EdgeRuntime } from '../src/edge-runtime'
import { runServer } from '../src/server'
import { createHandler } from '../src/server/create-handler'
import { IncomingMessage, ServerResponse } from 'http'
import { Socket } from 'net'
import fetch from 'node-fetch'

test('waitUntil reports a dispatch failure while effects remain pending', async () => {
  const runtime = new EdgeRuntime()
  const error = runtime.evaluate<Error>(`
    globalThis.dispatchError = new Error('dispatch failed')
    globalThis.started = new Promise(start => {
      addEventListener('fetch', async event => {
        event.waitUntil(new Promise(done => { globalThis.finishEffect = done }))
        start()
        await new Promise(done => { globalThis.finishDispatch = done })
        throw { toString() { throw globalThis.dispatchError } }
      })
    })
    globalThis.dispatchError
  `)
  const { handler, waitUntil } = createHandler({ runtime })
  const request = new IncomingMessage(new Socket())
  request.method = 'GET'
  request.url = '/'
  request.headers.host = 'localhost'
  const dispatchFailure = expect(
    handler(request, new ServerResponse(request)),
  ).rejects.toBe(error)
  await runtime.evaluate('started')
  const waitFailure = expect(waitUntil()).rejects.toBe(error)
  runtime.evaluate('finishDispatch()')
  await Promise.all([dispatchFailure, waitFailure])
  runtime.evaluate('finishEffect()')
  await expect(waitUntil()).resolves.toEqual([])
})

test('shares shutdown across concurrent and later close calls', async () => {
  const server = await runServer({ runtime: new EdgeRuntime() })
  const closing = server.close()
  await Promise.all([closing, server.close()])
  await expect(server.close()).resolves.toBeUndefined()
})

test.each(['same request', 'another request', 'open response'])(
  'close waits for %s after an effect rejects',
  async (pending) => {
    const runtime = new EdgeRuntime()
    runtime.evaluate(`
      addEventListener('fetch', event => {
        const path = new URL(event.request.url).pathname
        if (path === '/') {
          event.waitUntil(new Promise((_, reject) => {
            globalThis.fail = () => reject(new Error('effect failed'))
          }))
        }
        if ('${pending}' === 'same request' || path === '/other') {
          event.waitUntil(new Promise(resolve => { globalThis.finish = resolve }))
        }
        if (path === '/stream') {
          event.respondWith(new Response(new ReadableStream({
            start(controller) {
              controller.enqueue(new Uint8Array([42]))
              globalThis.finish = () => controller.close()
            }
          })))
        } else {
          event.respondWith(new Response('ok'))
        }
      })
    `)

    const server = await runServer({ runtime })
    await (await fetch(server.url)).text()
    if (pending === 'another request') {
      await (await fetch(server.url + 'other')).text()
    }
    const stream =
      pending === 'open response'
        ? await fetch(server.url + 'stream', {
            headers: { connection: 'close' },
          })
        : null
    const rejected = jest.fn()
    const closing = server.close().catch(rejected)
    runtime.evaluate('fail()')
    await new Promise<void>((resolve) => setImmediate(resolve))
    const early = rejected.mock.calls.length

    runtime.evaluate('finish()')
    await stream?.text()
    await closing
    expect(early).toBe(0)
    expect(rejected).toHaveBeenCalledTimes(1)
    const error = rejected.mock.calls[0][0]
    expect(error.message).toBe('effect failed')
    await expect(server.close()).rejects.toBe(error)
  },
)
