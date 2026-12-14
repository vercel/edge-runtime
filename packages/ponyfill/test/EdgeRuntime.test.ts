const isEdge = process.env.EDGE_RUNTIME_EXISTS === 'true'

test(`uses the ${isEdge ? 'Edge Runtime globals' : 'Node.js primitives'}`, () => {
  expect(typeof Reflect.get(globalThis, 'EdgeRuntime')).toBe(
    isEdge ? 'string' : 'undefined',
  )

  const ponyfill: typeof import('..') = require('..')
  if (isEdge) {
    // The stream constructors can be identical in both environments. Fetch
    // distinguishes the current Edge context from a second primitives instance.
    expect(ponyfill.fetch).toBe(globalThis.fetch)
    expect(ponyfill.CompressionStream).toBe(globalThis.CompressionStream)
    expect(ponyfill.DecompressionStream).toBe(globalThis.DecompressionStream)
  } else {
    expect(ponyfill).toBe(require('@edge-runtime/primitives'))
  }
})
