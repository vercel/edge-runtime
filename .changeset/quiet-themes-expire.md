---
'@edge-runtime/cookies': patch
---

Preserve `Max-Age=0` when parsing an existing Set-Cookie header and updating another response cookie. Ignore Max-Age values that are not decimal integers.
