---
'edge-runtime': patch
---

Cancel pending response body reads when a client disconnects and release the stream reader when piping finishes.
