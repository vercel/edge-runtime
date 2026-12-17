---
'@edge-runtime/cookies': patch
---

`stringifyCookie` now throws a descriptive `TypeError` (naming the cookie, with the original `URIError` attached as `cause`) instead of letting an unguarded `encodeURIComponent` call throw a raw, hard-to-trace `URIError: URI malformed`.

This can happen whenever a cookie value contains an unpaired UTF-16 surrogate code point — a valid JS string, but not valid Unicode. `parseCookie`'s `decodeURIComponent` call already guards against the read-side version of this problem; `stringifyCookie`'s `encodeURIComponent` call on the write side did not, so any `ResponseCookies#set()` (e.g. in Next.js middleware/route handlers) with such a value crashed the request with a stack trace pointing into minified library internals instead of the offending cookie.
