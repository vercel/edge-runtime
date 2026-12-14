import * as Edge from '..'

const textEncoder: Edge.TextEncoder = new Edge.TextEncoder()
const textDecoder: Edge.TextDecoder = new Edge.TextDecoder()
// @ts-expect-error TextEncoder accepts strings.
textEncoder.encode(42)
// @ts-expect-error TextDecoder accepts bytes.
textDecoder.decode('hello')
const source: Edge.ReadableStream<string> = new Edge.ReadableStream<string>({
  start(controller) {
    controller.enqueue(textDecoder.decode(textEncoder.encode('hello')))
    controller.close()
  },
})
const encoder: Edge.TextEncoderStream = new Edge.TextEncoderStream()
const decoder: Edge.TextDecoderStream = new Edge.TextDecoderStream()
const zip: Edge.CompressionStream = new Edge.CompressionStream('gzip')
const unzip: Edge.DecompressionStream = new Edge.DecompressionStream('gzip')
const sizes: Edge.TransformStream<string, number> = new Edge.TransformStream({
  transform(chunk, controller) {
    controller.enqueue(chunk.length)
  },
})
const result = source
  .pipeThrough(encoder)
  .pipeThrough(zip)
  .pipeThrough(unzip)
  .pipeThrough(decoder)
  .pipeThrough(sizes)
const reader: Edge.ReadableStreamDefaultReader<number> = result.getReader()
const sink: Edge.WritableStream<number> = new Edge.WritableStream<number>()
const writer: Edge.WritableStreamDefaultWriter<number> = sink.getWriter()

// @ts-expect-error The transform outputs numbers.
const strings: Edge.ReadableStreamDefaultReader<string> = reader
// @ts-expect-error The writer accepts numbers.
writer.write('wrong chunk')

declare const bytes: Edge.ReadableStream<Uint8Array>
const byob: Edge.ReadableStreamBYOBReader = new Edge.ReadableStreamBYOBReader(
  bytes,
)
byob.releaseLock()
const fromStream: Edge.ReadableStreamBYOBReader = bytes.getReader({
  mode: 'byob',
})
const inferred: InstanceType<typeof Edge.ReadableStreamBYOBReader> = fromStream
const closed: Promise<void> = inferred.closed
// @ts-expect-error A BYOB reader requires a byte stream.
new Edge.ReadableStreamBYOBReader(source)
