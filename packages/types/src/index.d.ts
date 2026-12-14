import './globals'
import type * as Edge from '@edge-runtime/primitives'

// TypeScript 6 uses globals.d.ts directly. On older compilers Node 24 can
// already declare URLPattern, so its constructor must match exactly.
// @ts-ignore -- Edge projects do not require Node declarations.
type NodeUrl = typeof import('node:url')

// An unresolved module has an unrestricted key set. Use the polyfill for
// that case and for Node versions without a URLPattern export.
type PatternConstructor = string extends keyof NodeUrl
  ? typeof Edge.URLPattern
  : NodeUrl extends { URLPattern: infer T }
    ? T
    : typeof Edge.URLPattern

declare global {
  interface URLPattern extends InstanceType<PatternConstructor> {}
  var URLPattern: PatternConstructor
}
