export type ReadableStreamBYOBReader = globalThis.ReadableStreamBYOBReader
export declare const ReadableStreamBYOBReader: {
  prototype: ReadableStreamBYOBReader
  // Keep accepting Uint8Array streams without narrowing their backing buffer.
  new (stream: ReadableStream<Uint8Array>): ReadableStreamBYOBReader
}

export type CompressionStream = globalThis.CompressionStream
export declare const CompressionStream: typeof globalThis.CompressionStream

export type DecompressionStream = globalThis.DecompressionStream
export declare const DecompressionStream: typeof globalThis.DecompressionStream

export type ReadableStream<R = any> = globalThis.ReadableStream<R>
export declare const ReadableStream: typeof globalThis.ReadableStream

export type ReadableStreamDefaultReader<R = any> =
  globalThis.ReadableStreamDefaultReader<R>
export declare const ReadableStreamDefaultReader: typeof globalThis.ReadableStreamDefaultReader

export type TransformStream<I = any, O = any> = globalThis.TransformStream<I, O>
export declare const TransformStream: typeof globalThis.TransformStream

export type WritableStream<W = any> = globalThis.WritableStream<W>
export declare const WritableStream: typeof globalThis.WritableStream

export type WritableStreamDefaultWriter<W = any> =
  globalThis.WritableStreamDefaultWriter<W>
export declare const WritableStreamDefaultWriter: typeof globalThis.WritableStreamDefaultWriter
