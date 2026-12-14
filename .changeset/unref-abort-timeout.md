---
'@edge-runtime/primitives': patch
---

Allow an idle Node.js process to exit while an AbortSignal.timeout() is pending. Preserve long deadlines beyond the host timer limit and reject out-of-range delays with a `TypeError`.
