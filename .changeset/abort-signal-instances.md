---
'@edge-runtime/primitives': patch
---

Export the `AbortSignal` instance type for named and aliased imports and accept non-string reasons in `AbortSignal.abort()`. TypeScript now rejects direct construction with `new AbortSignal()`, which throws at runtime.
