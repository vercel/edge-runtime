---
'@edge-runtime/primitives': patch
---

Correct AbortSignal instance types and accept non-string reasons in `AbortSignal.abort()`. TypeScript now rejects direct construction with `new AbortSignal()`, which throws at runtime.
