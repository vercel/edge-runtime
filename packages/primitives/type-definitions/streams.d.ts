// Keep the existing constructor signature for callers with a Uint8Array stream.
declare class BYOBReader {
  constructor(stream: ReadableStream<Uint8Array>)
  get closed(): Promise<undefined>
  cancel(reason?: any): Promise<void>
  read<T extends ArrayBufferView>(
    view: T,
  ): Promise<{ done: false; value: T } | { done: true; value: T | undefined }>
  releaseLock(): void
}

export type ReadableStreamBYOBReader = globalThis.ReadableStreamBYOBReader
export declare const ReadableStreamBYOBReader: typeof BYOBReader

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
