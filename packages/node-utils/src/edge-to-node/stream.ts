import { Readable } from 'node:stream'

// DOM and Node stream declarations differ on the getReader overloads.
type FromWeb = typeof Readable.fromWeb
export const toToReadable = Readable.fromWeb as FromWeb &
  ((stream: ReadableStream, options?: Parameters<FromWeb>[1]) => Readable)
