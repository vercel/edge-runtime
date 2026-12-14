---
'@edge-runtime/primitives': patch
'edge-runtime': patch
'@edge-runtime/vm': patch
---

Prevent rejected `respondWith()` promises from going unhandled while an async fetch listener is still running.

Prevent cleanup of rejected `waitUntil()` tasks from creating additional unhandled rejections.

Include in-flight requests when the server waits for background work or closes. Report observed effects that reject before the response arrives. Include follow-up tasks registered while earlier work is pending.

Share one subscription per pending thenable across `waitUntil()` observers while preserving repeated primitive values in the results.

Wait for remaining background tasks before reporting a failure from `waitUntil()`. Also wait for the HTTP server to finish closing before `close()` rejects. Repeated calls to `close()` share the same result.
