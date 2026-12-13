import { ReadableStream } from '@edge-runtime/primitives'
import { once } from 'node:events'
import { PassThrough } from 'node:stream'
import { buildToReadableStream } from '../../src'

const toReadableStream = buildToReadableStream({ ReadableStream, Uint8Array })

it('stops forwarding data after cancellation and lets the input drain', async () => {
  const input = new PassThrough()
  const reader = toReadableStream(input).getReader()
  input.write('first')
  expect((await reader.read()).value).toEqual(new TextEncoder().encode('first'))
  await reader.cancel()

  expect(input.destroyed).toBe(false)
  const end = once(input, 'end')
  input.end('last')
  await end
  expect(input.listenerCount('data')).toBe(0)
})

it('rejects a pending read if the input closes prematurely', async () => {
  const input = new PassThrough()
  const reader = toReadableStream(input).getReader()
  const pending = reader.read()
  input.destroy()
  await expect(pending).rejects.toMatchObject({
    code: 'ERR_STREAM_PREMATURE_CLOSE',
  })
})

it('observes late input errors after cancellation and releases listeners', async () => {
  const input = new PassThrough()
  const body = toReadableStream(input)
  await body.cancel()
  const closed = new Promise<void>((resolve) => input.once('close', resolve))
  input.destroy(new Error('input failed'))
  await closed

  for (const name of ['data', 'end', 'close', 'error', 'finish']) {
    expect(input.listenerCount(name)).toBe(0)
  }
})
