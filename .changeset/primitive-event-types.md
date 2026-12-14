---
'@edge-runtime/primitives': patch
---

Declare `FetchEvent` and `PromiseRejectionEvent` as subclasses of `Event` and expose the rejection event constructor, promise and reason in TypeScript.

`FetchEvent.response` can hold the promise passed to `respondWith()`. Await the property before reading response fields when the handler can return a promise.

`FetchEvent.waitUntil()` accepts promises that resolve to values. The `awaiting` set now types their results as `unknown`.

Use the host event types for `new EventTarget()` so it accepts `Event` instances from the same package. Explicit event maps keep their existing listener types.

`new FetchEvent(request)` preserves the supplied request subtype. Use the default `FetchEvent` type if you need to replace it with a plain request.
