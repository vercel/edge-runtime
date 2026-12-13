---
'@edge-runtime/node-utils': patch
---

Stop forwarding Node.js request data after the web reader cancels, and reject pending reads if the input closes prematurely.

Convert decoded string chunks back to bytes using the Node stream's encoding, defaulting to UTF-8.
