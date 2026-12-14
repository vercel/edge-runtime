---
'@edge-runtime/format': patch
---

Keep subsequent arguments when the first value passed to the formatter has a custom inspector. Preserve literal percent signs in standalone strings and custom inspector output. Read custom inspector getters once per argument. Use ordinary formatting when an inspector returns its receiver. Preserve visibility settings and circular references when an inspector returns an object.
