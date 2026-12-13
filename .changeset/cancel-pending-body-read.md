---
'edge-runtime': patch
---

Cancel pending response body reads when a client disconnects or a response write throws and release readers after piping or iterating a body. Preserve the original read, write, or chunk error if stream cleanup also fails.
