---
'@edge-runtime/vm': patch
---

Declare the existing `performance` and `WebSocket` globals on `EdgeContext` so TypeScript callers can use them with `noPropertyAccessFromIndexSignature`. Type event listeners on the initialized `EdgeVM.context` so fetch handlers infer `FetchEvent`. Allow URL objects and requests created with `vm.context.Request` as inputs to `dispatchFetch()`.

`VMContext.WebAssembly` is optional because it is initially available only inside evaluated code. Check the host property before using it. Its type follows the host libraries and is `unknown` when they omit WebAssembly.
