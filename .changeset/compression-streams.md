---
'@edge-runtime/primitives': minor
'@edge-runtime/vm': minor
'@edge-runtime/ponyfill': minor
---

Expose `CompressionStream` and `DecompressionStream` as runtime constructors and TypeScript instance types. Export instance types for `TextEncoder`, `TextDecoder` and the other Web Streams constructors. Derive encoder and decoder instance types from their constructors so they also work with Node types alone. Preserve stream chunk types across imports. Use the platform reader type for both `new ReadableStreamBYOBReader(stream)` and `stream.getReader({ mode: "byob" })`. The `closed` promise is now typed as `Promise<void>`.
