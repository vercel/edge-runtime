---
'@edge-runtime/node-utils': patch
---

Handle responses from async web handlers created in another JavaScript realm. Return the response setup promise so the caller can handle a rejected web handler.
