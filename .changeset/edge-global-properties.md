---
'@edge-runtime/types': patch
---

Expose EdgeRuntime, FetchEvent and URLPattern on globalThis and type EdgeRuntime as a string. Allow the same typed fetch listener to be registered and removed. Allow `FetchEvent` and `URLPattern` as instance types with the DOM library. Preserve the existing `URLPattern` constructor when Node 24 types are loaded.
