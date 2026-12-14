import { ReadableStream } from '@edge-runtime/ponyfill'
import { once } from 'events'
import { PassThrough, Writable } from 'stream'

import {
  consumeUint8ArrayReadableStream,
  pipeBodyStreamToResponse,
} from '../src/server/body-streams'

describe('consumeUint8ArrayReadableStream', () => {
  test('closes body stream when iteration breaks', async () => {
    const pull = jest.fn((controller: ReadableStreamDefaultController) => {
      controller.enqueue(new Uint8Array(pull.mock.calls.length))
    })
    const cancel = jest.fn()
    const readable = new ReadableStream({
      pull,
      cancel,
    })

    const consumable = consumeUint8ArrayReadableStream(readable)
    for await (const chunk of consumable) {
      expect(chunk).toEqual(new Uint8Array([0]))
      break
    }
    expect(pull).toBeCalledTimes(2)
    expect(cancel).toBeCalledTimes(1)
    expect(cancel).toBeCalledWith(undefined)
    expect(readable.locked).toBe(false)
  })

  test('releases the reader after a failed read', async () => {
    const error = new Error('read failed')
    const body = new ReadableStream({
      start(controller) {
        controller.error(error)
      },
    })

    await expect(consumeUint8ArrayReadableStream(body).next()).rejects.toBe(
      error,
    )
    expect(body.locked).toBe(false)
  })
})

describe('pipeBodyStreamToResponse', () => {
  test('cancels a pending read when the response closes', async () => {
    const cancel = jest.fn()
    const body = new ReadableStream<Uint8Array>({ cancel })
    const response = new PassThrough()
    const piping = pipeBodyStreamToResponse(body, response)

    const closed = once(response, 'close')
    response.destroy()
    await closed
    expect(cancel).toHaveBeenCalledTimes(1)
    await piping
    expect(body.locked).toBe(false)
    expect(response.listenerCount('drain')).toBe(0)
  })

  test.each(['before', 'during'])(
    'cancels when the response finishes %s piping without closing',
    async (when) => {
      const cancel = jest.fn()
      const body = new ReadableStream<Uint8Array>({ cancel })
      const response = new PassThrough({ autoDestroy: false })
      const finished = once(response, 'finish')
      if (when === 'before') {
        response.end()
        await finished
      }

      const piping = pipeBodyStreamToResponse(body, response)
      if (when === 'during') {
        response.end()
        await finished
      }

      expect(response.destroyed).toBe(false)
      expect(cancel).toHaveBeenCalledTimes(1)
      await piping
      expect(body.locked).toBe(false)
      expect(response.listenerCount('drain')).toBe(0)
      expect(response.listenerCount('finish')).toBe(0)
      expect(response.listenerCount('close')).toBe(0)
    },
  )

  test('does not write a queued chunk after end while finish is pending', async () => {
    const cancel = jest.fn()
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([42]))
      },
      cancel,
    })
    const response = new Writable({
      final(callback) {
        setImmediate(callback)
      },
    })
    const write = jest.spyOn(response, 'write')
    const finished = once(response, 'finish')
    const piping = pipeBodyStreamToResponse(body, response)
    response.end()

    await Promise.all([piping, finished])
    expect(write).not.toHaveBeenCalled()
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(body.locked).toBe(false)
  })

  test('propagates a body error without waiting for drain', async () => {
    const error = new Error('body failed')
    let fail!: () => void
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([42]))
        fail = () => controller.error(error)
      },
    })
    const response = new PassThrough({ highWaterMark: 1 })
    const readable = once(response, 'readable')
    const piping = pipeBodyStreamToResponse(body, response)

    await readable
    expect(response).toHaveProperty('writableNeedDrain', true)
    fail()
    await expect(piping).rejects.toBe(error)
    expect(body.locked).toBe(false)
    for (const event of ['error', 'drain', 'finish', 'close']) {
      expect(response.listenerCount(event)).toBe(0)
    }
    response.destroy()
  })

  test('propagates cancellation errors while waiting for drain', async () => {
    const error = new Error('cancel failed')
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1]))
      },
      cancel() {
        throw error
      },
    })
    const response = new PassThrough({ highWaterMark: 1 })
    const write = jest.spyOn(response, 'write')
    const readable = once(response, 'readable')
    const piping = pipeBodyStreamToResponse(body, response)

    await readable
    expect(write).toHaveReturnedWith(false)
    response.destroy()
    await expect(piping).rejects.toBe(error)
    expect(body.locked).toBe(false)
    expect(response.listenerCount('drain')).toBe(0)
  })

  test.each([1, 16])(
    'stops on an asynchronous write error with highWaterMark %i',
    async (highWaterMark) => {
      const error = new Error('write failed')
      const cancel = jest.fn(() => Promise.reject(new Error('cancel failed')))
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array([42]))
        },
        cancel,
      })
      const response = new Writable({
        autoDestroy: false,
        highWaterMark,
        write(_chunk, _encoding, callback) {
          setImmediate(callback, error)
        },
      })

      await expect(pipeBodyStreamToResponse(body, response)).rejects.toBe(error)
      expect(cancel).toHaveBeenCalledTimes(1)
      expect(cancel).toHaveBeenCalledWith(error)
      expect(body.locked).toBe(false)
      for (const event of ['error', 'drain', 'finish', 'close']) {
        expect(response.listenerCount(event)).toBe(0)
      }
    },
  )

  test('cancels the body with the write error if writing fails', async () => {
    const error = new Error('write failed')
    const cancel = jest.fn(() => Promise.reject(new Error('cancel failed')))
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([42]))
      },
      cancel,
    })
    const response = new PassThrough()
    jest.spyOn(response, 'write').mockImplementation(() => {
      throw error
    })

    await expect(pipeBodyStreamToResponse(body, response)).rejects.toBe(error)
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(cancel).toHaveBeenCalledWith(error)
    expect(body.locked).toBe(false)
    expect(response.listenerCount('drain')).toBe(0)
    expect(response.listenerCount('close')).toBe(0)
  })

  test('releases the reader and listeners after a normal response', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([42]))
        controller.close()
      },
    })
    const response = new PassThrough()

    await pipeBodyStreamToResponse(body, response)
    expect(response.read()).toEqual(Buffer.from([42]))
    expect(body.locked).toBe(false)
    expect(response.listenerCount('drain')).toBe(0)
    expect(response.listenerCount('close')).toBe(0)
  })
})

test.each(['iterate', 'pipe'])(
  '%s accepts Uint8Array subclasses',
  async (mode) => {
    class Bytes extends Uint8Array {}
    // Node 18's Buffer declarations predate generic Uint8Array. Keep the
    // original Buffer instance so the test exercises the subclass.
    const chunks = [Buffer.from([0, 255]) as Uint8Array, new Bytes([42])]
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk)
        controller.close()
      },
    })

    if (mode === 'iterate') {
      const received = []
      for await (const chunk of consumeUint8ArrayReadableStream(body)) {
        received.push(chunk)
      }
      expect(received).toEqual(chunks)
    } else {
      const response = new PassThrough()
      const received: number[] = []
      response.on('data', (chunk) => received.push(...chunk))
      await pipeBodyStreamToResponse(body, response)
      expect(received).toEqual([0, 255, 42])
    }
    expect(body.locked).toBe(false)
  },
)

test.each(['iterate', 'pipe'])(
  '%s preserves the chunk error if cancellation fails',
  async (mode) => {
    const cancel = jest.fn(() => Promise.reject(new Error('cancel failed')))
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue('not bytes')
      },
      cancel,
    })
    const result =
      mode === 'iterate'
        ? consumeUint8ArrayReadableStream(body).next()
        : pipeBodyStreamToResponse(body, new PassThrough())

    await expect(result).rejects.toThrow(
      'This ReadableStream did not return bytes.',
    )
    expect(cancel).toHaveBeenCalledWith(expect.any(TypeError))
    expect(body.locked).toBe(false)
    await new Promise<void>((resolve) => setImmediate(resolve))
  },
)
