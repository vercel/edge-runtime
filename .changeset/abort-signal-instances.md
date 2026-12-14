---
'@edge-runtime/primitives': patch
---

Export the `AbortController`, `AbortSignal`, and `DOMException` instance types for named and aliased imports and accept non-string reasons in both abort methods. Include `reason` and `throwIfAborted()` when using older Node 18 types. TypeScript now rejects direct construction with `new AbortSignal()`, which throws at runtime.

Recognize native signals from requests and their clones in `instanceof AbortSignal` checks.

Use native cancellation state so Edge and Node signals can be composed on hosts that provide `AbortSignal.any()`. Check that the method exists before calling it on older Node versions.
