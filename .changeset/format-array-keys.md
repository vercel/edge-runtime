---
'@edge-runtime/format': patch
---

Format arrays and typed arrays whose own `keys` property shadows the built-in method. Preserve symbol properties and inspect shadowed typed array metadata without invoking its getters. Show consecutive empty slots in sparse arrays as a count without checking each empty slot. Preserve negative zero in floating-point arrays. Use prototype descriptors to identify the type without calling `constructor` getters. Preserve indexed elements and empty slots when an array has a null prototype. Mark non-enumerable properties such as `[length]` with brackets in `%o` output. Recognize Float16Array and typed arrays with custom display tags.
