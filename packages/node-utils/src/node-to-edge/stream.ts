import { Buffer } from 'node:buffer'
import { finished, type Readable } from 'node:stream'

interface Dependencies {
  ReadableStream: typeof ReadableStream
  Uint8Array: typeof Uint8Array
}

export function buildToReadableStream(dependencies: Dependencies) {
  const { ReadableStream, Uint8Array } = dependencies
  return function toReadableStream(stream: Readable): ReadableStream {
    let controller: ReadableStreamDefaultController | undefined
    const onData = (chunk: Uint8Array | string) => {
      const bytes =
        typeof chunk === 'string'
          ? Buffer.from(chunk, stream.readableEncoding ?? 'utf8')
          : chunk
      controller?.enqueue(new Uint8Array(bytes))
    }

    return new ReadableStream({
      start(target) {
        controller = target
        const cleanup = finished(stream, { writable: false }, (error) => {
          cleanup()
          stream.off('data', onData)
          if (error) controller?.error(error)
          else controller?.close()
        })
        stream.on('data', onData)
      },
      cancel() {
        // Let incoming requests drain without destroying the response socket.
        // Keep observing errors until the Node stream finishes.
        controller = undefined
        stream.off('data', onData)
      },
    })
  }
}
