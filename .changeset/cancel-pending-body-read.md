---
'edge-runtime': patch
---

Cancel pending reads when the response finishes, the client disconnects, or a write fails. Report body errors even while waiting for the response to drain. Release readers after piping or iterating a body. Preserve the original read, write, or chunk error if stream cleanup also fails.

Accept Node.js `Buffer` and other `Uint8Array` subclasses when iterating or piping a response body.

Return HTTP 500 when a response body fails before headers are sent. Abort partial responses so clients can detect an incomplete body.
