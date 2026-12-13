---
'@edge-runtime/primitives': patch
'@edge-runtime/vm': patch
---

Use the native DOMException constructor so built-in API errors pass `instanceof DOMException` and abort reasons expose their numeric codes.
