import './globals'
import type * as Edge from '@edge-runtime/primitives'

// TypeScript 6 includes URLPattern in both lib.dom and lib.webworker.
declare global {
  var URLPattern: typeof Edge.URLPattern
}
