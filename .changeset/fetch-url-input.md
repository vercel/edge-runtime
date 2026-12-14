---
'@edge-runtime/primitives': patch
---

Allow TypeScript callers to pass a URL object directly to fetch. Export the instance types for `URL` and `URLSearchParams` so they can be imported under aliases. Type the optional `duplex: 'half'` setting for both `Request` and `fetch`. Preserve the `duplex` property in the return type of `Request.clone()`.
