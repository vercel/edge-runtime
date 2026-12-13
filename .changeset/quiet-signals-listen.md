---
'@edge-runtime/primitives': patch
---

Keep `AbortSignal.onabort` independent of listeners registered with `addEventListener` and preserve callback order when replacing the handler.
