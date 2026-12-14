---
'@edge-runtime/primitives': patch
'edge-runtime': patch
'@edge-runtime/vm': patch
---

Prevent cleanup of rejected `waitUntil()` tasks from creating additional unhandled rejections.

Include in-flight requests when the server waits for background work or closes. Include follow-up tasks registered while earlier work is pending.

Resolve `waitUntil()` inputs once so pending thenables share a single subscription across observers.
