---
'@edge-runtime/node-utils': patch
---

Stop forwarding Node.js request data after the web reader cancels, and reject pending reads if the input closes prematurely.
