---
'@edge-runtime/vm': patch
---

Declare the existing `performance` and `WebSocket` globals on `EdgeContext` so TypeScript callers can use them with `noPropertyAccessFromIndexSignature`. Type event listeners on the initialized `EdgeVM.context` so fetch handlers infer `FetchEvent`.
