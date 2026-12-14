// Reference required types from the default lib

/// <reference lib="ES2019" />

import * as Edge from '@edge-runtime/primitives'

// Merge with the worker interface without adding Edge-only fields to it.
type FetchEventBase = typeof globalThis extends { importScripts: unknown }
  ? {}
  : Edge.FetchEvent

type FetchListener = (event: Edge.FetchEvent) => void

declare global {
  function addEventListener(type: 'fetch', listener: FetchListener): void
  function removeEventListener(type: 'fetch', listener: FetchListener): void
  var EdgeRuntime: string
  interface FetchEvent extends FetchEventBase {}
  // Keep the native constructor when lib.webworker already declares FetchEvent.
  var FetchEvent: typeof globalThis extends {
    importScripts: unknown
    FetchEvent: infer T
  }
    ? T
    : typeof Edge.FetchEvent
}
