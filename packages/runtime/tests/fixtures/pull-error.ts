import { EdgeRuntime, runServer } from '../../src'
import { createLogger } from '../../src/cli/logger'
import assert from 'assert'
import fetch from 'node-fetch'

async function main() {
  const runtime = new EdgeRuntime()
  const errors: string[] = []
  const logger = createLogger()
  logger.error = (message) => errors.push(message)

  runtime.evaluate(`
    addEventListener('fetch', event => {
      const stream = new ReadableStream({
        pull(controller) {
          throw new Error('expected pull error');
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

  try {
    const url = new URL(server.url)
    const response = await fetch(String(url))
    assert.strictEqual(response.status, 500)
    assert.strictEqual(await response.text(), '')
    assert.deepStrictEqual(errors, ['Error: expected pull error'])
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
