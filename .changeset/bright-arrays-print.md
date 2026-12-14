---
'@edge-runtime/format': patch
---

Format JSON arrays with `%j` in one pass so unsupported array entries print as `null` and `toJSON` receives the correct index.
