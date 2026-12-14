---
'@edge-runtime/primitives': patch
---

Allow TypeScript callers to pass a URL object directly to fetch. Export the instance types for `URL`, `URLSearchParams`, `Headers`, `FormData`, `File`, `Blob` and `WebSocket` so they can be imported under aliases. Type the optional `duplex: 'half'` setting for both `Request` and `fetch`. Return an instance of the exported `Request` from `clone()` and preserve `duplex` in its return type. Allow subclasses to call `super.clone()` with Node, DOM and worker types.

Apply the default half-duplex mode to streamed uploads when callers explicitly pass `duplex: undefined` to `Request` or `fetch`. Preserve inherited request options and read getters on the original object. Keep the referrer and referrer policy when copying a request with empty options.
