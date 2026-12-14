import { fetch } from '@edge-runtime/ponyfill'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { EdgeRuntime } from '../src/edge-runtime'
import { createHandler, runServer } from '../src/server'

test('preserves request bytes when middleware sets a stream encoding', async () => {
  const runtime = new EdgeRuntime()
  runtime.evaluate(`
    addEventListener('fetch', event => {
      event.respondWith(new Response(event.request.body))
    })
  `)
  const { handler } = createHandler({ runtime })
  const server = createServer((req, res) => {
    req.setEncoding('latin1')
    return handler(req, res)
  })
  server.listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    const response = await fetch(`http://127.0.0.1:${port}`, {
      method: 'POST',
      headers: { connection: 'close' },
      body: 'café',
    })
    expect(await response.text()).toBe('café')
  } finally {
    const closed = once(server, 'close')
    server.close()
    await closed
  }
})

test('can await request body cancellation before responding', async () => {
  const runtime = new EdgeRuntime()
  runtime.evaluate(`
    addEventListener('fetch', event => {
      event.respondWith(event.request.body.cancel().then(() => new Response('done')))
    })
  `)
  const server = await runServer({ runtime, host: '127.0.0.1' })
  try {
    const response = await fetch(server.url, {
      method: 'POST',
      headers: { connection: 'close' },
      body: 'ignored',
      signal: AbortSignal.timeout(2000),
    })
    expect(await response.text()).toBe('done')
  } finally {
    await server.close()
  }
})
