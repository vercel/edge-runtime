---
'@edge-runtime/format': patch
---

Format JSON arrays with `%j` in one pass so unsupported array entries print as `null` and `toJSON` receives the correct index. Only mark references to ancestors as `[Circular]` so shared values print in each branch.
