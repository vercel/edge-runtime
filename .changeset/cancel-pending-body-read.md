---
'edge-runtime': patch
---

Cancel pending response body reads when the response finishes, a client disconnects, or a response write throws and release readers after piping or iterating a body. Preserve the original read, write, or chunk error if stream cleanup also fails.

Accept Node.js `Buffer` and other `Uint8Array` subclasses when iterating or piping a response body.
