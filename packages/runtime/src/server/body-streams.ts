import type { IncomingMessage } from 'http'
import type { Writable } from 'stream'
import { Buffer } from 'node:buffer'
import { finished } from 'node:stream'

type BodyStream = ReadableStream<Uint8Array>

export function requestToBodyStream(
  request: IncomingMessage,
  KUint8Array: typeof Uint8Array,
  KReadableStream: typeof ReadableStream,
): BodyStream {
  let controller: ReadableStreamDefaultController<Uint8Array> | undefined
  const onData = (chunk: Uint8Array | string) => {
    const bytes =
      typeof chunk === 'string'
        ? Buffer.from(chunk, request.readableEncoding ?? 'utf8')
        : chunk
    controller?.enqueue(new KUint8Array(bytes))
  }

  return new KReadableStream<Uint8Array>({
    start(target) {
      controller = target
      const cleanup = finished(request, (error) => {
        cleanup()
        request.off('data', onData)
        if (error) controller?.error(error)
        else controller?.close()
      })
      request.on('data', onData)
    },
    cancel() {
      // Let the request drain and keep observing errors until it finishes.
      // Destroying the input would also close the response socket.
      controller = undefined
      request.off('data', onData)
    },
  })
}

function isUint8ArrayChunk(value: any): value is Uint8Array {
  return value?.constructor?.name == 'Uint8Array'
}

/**
 * Creates an async iterator from a ReadableStream that ensures that every
 * emitted chunk is a `Uint8Array`. If there is some invalid chunk it will
 * throw.
 */
export async function* consumeUint8ArrayReadableStream(
  body?: ReadableStream,
): AsyncGenerator<Uint8Array, void, unknown> {
  const reader = body?.getReader()
  if (reader) {
    let error
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          return
        }

        if (!isUint8ArrayChunk(value)) {
          error = new TypeError('This ReadableStream did not return bytes.')
          break
        }
        yield value
      }
    } finally {
      if (error) {
        reader.cancel(error)
        throw error
      } else {
        reader.cancel()
      }
    }
  }
}

/**
 * Pipes the chunks of a BodyStream into a Response. This optimizes for
 * laziness, pauses reading if we experience back-pressure, and handles early
 * disconnects by the client on the other end of the server response.
 */
export async function pipeBodyStreamToResponse(
  body: BodyStream | null,
  res: Writable,
) {
  if (!body) return

  // If the client has already disconnected, then we don't need to pipe anything.
  if (res.destroyed) return body.cancel()

  // When the server pushes more data than the client reads, then we need to
  // wait for the client to catch up before writing more data. We register this
  // generic handler once so that we don't incur constant register/unregister
  // calls.
  let drainResolve: () => void
  res.on('drain', () => drainResolve?.())

  // If the user aborts, then we'll receive a close event before the
  // body closes. In that case, we want to end the streaming.
  let open = true
  res.on('close', () => {
    open = false
    drainResolve?.()
  })

  const reader = body.getReader()
  while (open) {
    const { done, value } = await reader.read()
    if (done) break

    if (!isUint8ArrayChunk(value)) {
      const error = new TypeError('This ReadableStream did not return bytes.')
      reader.cancel(error)
      throw error
    }

    if (open) {
      const bufferSpaceAvailable = res.write(value)

      // If there's no more space in the buffer, then we need to wait on the
      // client to read data before pushing again.
      if (!bufferSpaceAvailable) {
        await new Promise<void>((res) => {
          drainResolve = res
        })
      }
    }

    // If the client disconnected early, then we need to cleanup the stream.
    // This cannot be joined with the above if-statement, because the client may
    // have disconnected while waiting for a drain signal.
    if (!open) {
      return reader.cancel()
    }
  }
}
