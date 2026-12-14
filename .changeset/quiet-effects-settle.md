---
'@edge-runtime/primitives': patch
'edge-runtime': patch
---

Prevent cleanup of rejected `waitUntil()` tasks from creating additional unhandled rejections.

Include in-flight requests when the server waits for background work or closes.
