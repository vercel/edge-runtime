---
'edge-runtime': patch
---

Cancel pending response body reads when a client disconnects and release readers after piping or iterating a body. Preserve the original read or chunk error if stream cleanup also fails.
