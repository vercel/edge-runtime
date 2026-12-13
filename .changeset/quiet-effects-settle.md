---
'@edge-runtime/primitives': patch
'edge-runtime': patch
---

Prevent cleanup of rejected `waitUntil()` tasks from creating additional unhandled rejections.
