---
'@edge-runtime/node-utils': patch
'edge-runtime': patch
---

Convert decoded string chunks back to bytes using the Node stream's encoding, defaulting to UTF-8.

Allow runtime handlers to await request body cancellation before responding.
