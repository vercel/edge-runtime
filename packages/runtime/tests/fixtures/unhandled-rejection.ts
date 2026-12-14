import { EdgeRuntime, runServer } from '../../src'
import { createLogger } from '../../src/cli/logger'
import assert from 'assert'

async function main() {
  const runtime = new EdgeRuntime()
  const errors: string[] = []
  const logger = createLogger()
  logger.error = (message) => errors.push(message)

  runtime.evaluate(`
    addEventListener('fetch', event => {
      const url = new URL(event.request.url)
      const chunk = url.searchParams.get('chunk')
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('hi there'));
          // Let the client receive the first chunk before failing the stream.
          globalThis.sendInvalidChunk = () => controller.enqueue(JSON.parse(chunk))
        }
      });
      return event.respondWith(
        new Response(stream, {
          status: 200,
        })
      )
    })

    globalThis.rejections = 0
    addEventListener('unhandledrejection', () => globalThis.rejections++)
  `)

  const server = await runServer({ runtime, logger })

  const chunks = [1, 'String', true, { b: 1 }, [1], Buffer.from('Buffer')]

  try {
    for (const chunk of chunks) {
      const url = new URL(`${server.url}?chunk=${JSON.stringify(chunk)}`)
      const response = await fetch(String(url))
      assert.strictEqual(response.status, 200)
      const reader = response.body!.getReader()
      const first = await reader.read()
      assert.strictEqual(new TextDecoder().decode(first.value), 'hi there')
      runtime.evaluate('sendInvalidChunk()')
      await assert.rejects(reader.read())
      assert.deepStrictEqual(errors.splice(0), [
        'TypeError: This ReadableStream did not return bytes.',
      ])
    }
    await new Promise<void>((resolve) => setImmediate(resolve))
    assert.strictEqual(runtime.evaluate('rejections'), 0)
    return 'TEST PASSED!'
  } finally {
    await server.close()
  }
}

main()
  .then(console.log)
  .catch((error) => {
    console.log('TEST FAILED!')
    console.log(error)
  })
