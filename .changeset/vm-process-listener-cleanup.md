---
'@edge-runtime/vm': patch
---

Detach Node.js process listeners when the last `error` or `unhandledrejection` handler is removed so re-registering a handler does not duplicate notifications.
