---
'@edge-runtime/format': patch
---

Format symbols as `NaN` for numeric placeholders and inspect objects without a usable string conversion for `%s`. Preserve exceptions from custom conversion methods.

Preserve negative zero after numeric conversion and recognize hexadecimal prefixes in `%i` as Node.js does.
