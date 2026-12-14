import { types } from 'node:util'
import type { IncomingMessage } from 'http'
import type { Writable } from 'stream'
import { Readable } from 'stream'

type BodyStream = ReadableStream<Uint8Array>

/**
 * An interface that encapsulates body stream cloning
 * of an incoming request.
 */
export function getClonableBodyStream<T extends IncomingMessage>(
  incomingMessage: T,
  KUint8Array: typeof Uint8Array,
  KTransformStream: typeof TransformStream,
) {
  let bufferedBodyStream: BodyStream | null = null

  return {
    /**
     * Replaces the original request body if necessary.
     * This is done because once we read the body from the original request,
     * we can't read it again.
     */
    finalize(): void {
      if (bufferedBodyStream) {
        replaceRequestBody(
          incomingMessage,
          bodyStreamToNodeStream(bufferedBodyStream),
        )
      }
    },
    /**
     * Clones the body stream
     * to pass into a middleware
     */
    cloneBodyStream(): BodyStream {
      const originalStream =
        bufferedBodyStream ??
        requestToBodyStream(incomingMessage, KUint8Array, KTransformStream)
      const [stream1, stream2] = originalStream.tee()
      bufferedBodyStream = stream1
      return stream2
    },
  }
}

/**
 * Creates a ReadableStream from a Node.js HTTP request
 */
function requestToBodyStream(
  request: IncomingMessage,
  KUint8Array: typeof Uint8Array,
  KTransformStream: typeof TransformStream,
): BodyStream {
  const transform = new KTransformStream<Uint8Array, Uint8Array>({
    start(controller) {
      request.on('data', (chunk) =>
        controller.enqueue(new KUint8Array([...new Uint8Array(chunk)])),
      )
      request.on('end', () => controller.terminate())
      request.on('error', (err) => controller.error(err))
    },
  })

  return transform.readable as unknown as ReadableStream<Uint8Array>
}

function bodyStreamToNodeStream(bodyStream: BodyStream): Readable {
  const reader = bodyStream.getReader()
  return Readable.from(
    (async function* () {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          return
        }
        yield value
      }
    })(),
  )
}

function replaceRequestBody<T extends IncomingMessage>(
  base: T,
  stream: Readable,
): T {
  for (const key in stream) {
    let v = stream[key as keyof Readable] as any
    if (typeof v === 'function') {
      v = v.bind(stream)
    }
    base[key as keyof T] = v
  }

  return base
}

function assertByteChunk(
  reader: ReadableStreamDefaultReader,
  value: unknown,
): asserts value is Uint8Array {
  if (!types.isUint8Array(value)) {
    const error = new TypeError('This ReadableStream did not return bytes.')
    // A failed cancellation must not replace the chunk error.
    reader.cancel(error).catch(() => {})
    throw error
  }
}

/**
 * Creates an async iterator from a ReadableStream that ensures that every
 * emitted chunk is a `Uint8Array`. If there is some invalid chunk it will
 * throw.
 */
export async function* consumeUint8ArrayReadableStream(
  body?: ReadableStream,
): AsyncGenerator<Uint8Array, void, unknown> {
  if (!body) return
  const reader = body.getReader()
  let yielding = false
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return
      assertByteChunk(reader, value)
      yielding = true
      yield value
      yielding = false
    }
  } finally {
    // Only an early exit at yield needs cancellation. Waiting for a tee'd
    // branch to cancel could block the caller from consuming its sibling.
    if (yielding) reader.cancel().catch(() => {})
    reader.releaseLock()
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

  if (res.destroyed || res.writableEnded) return body.cancel()

  const reader = body.getReader()
  let cancellation: Promise<void> | undefined
  let failure: { error: unknown } | undefined
  let resolveDrain: (() => void) | undefined
  const onDrain = () => resolveDrain?.()
  const onStop = () => {
    // A writable may finish without closing, or emit both events. Keep the
    // first cancellation promise so a later close cannot hide its failure.
    cancellation ??= reader.cancel(failure?.error)
    onDrain()
  }

  const onError = (error: unknown) => {
    // A writable with autoDestroy disabled can error without closing or draining.
    failure = { error }
    onStop()
  }

  // A body can fail while the writable is blocked. Wake the drain waiter
  // so the next read reports the error without waiting for another write.
  reader.closed.catch(onDrain)
  res.once('error', onError)
  res.on('drain', onDrain)
  res.once('finish', onStop)
  res.once('close', onStop)
  try {
    while (!cancellation) {
      const { done, value } = await reader.read()
      if (done || cancellation) break
      // end() prevents writes immediately, even while _final delays finish.
      if (res.writableEnded || res.destroyed) {
        onStop()
        break
      }

      assertByteChunk(reader, value)
      try {
        if (res.write(value) || cancellation) continue
      } catch (error) {
        onError(error)
        break
      }
      await new Promise<void>((resolve) => {
        resolveDrain = resolve
      })
    }
  } finally {
    res.off('error', onError)
    res.off('finish', onStop)
    res.off('close', onStop)
    res.off('drain', onDrain)
    reader.releaseLock()
    // Cleanup can reject or wait for a tee sibling. Preserve the write failure.
    if (failure) cancellation?.catch(() => {})
    else if (cancellation) await cancellation
  }
  if (failure) throw failure.error
}
