---
'@edge-runtime/vm': patch
---

Declare the existing `performance` and `WebSocket` globals on `EdgeContext` so TypeScript callers can use them with `noPropertyAccessFromIndexSignature`.
