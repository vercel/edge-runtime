// Reference required types from the default lib

/// <reference lib="ES2019" />

import * as Edge from '@edge-runtime/primitives'

declare global {
  function addEventListener(
    type: 'fetch',
    listener: (event: Edge.FetchEvent) => void,
  ): void
  var EdgeRuntime: string
  // Keep the native constructor when lib.webworker already declares FetchEvent.
  var FetchEvent: typeof globalThis extends {
    importScripts: unknown
    FetchEvent: infer T
  }
    ? T
    : typeof Edge.FetchEvent
}
