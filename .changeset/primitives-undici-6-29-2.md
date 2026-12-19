---
'@edge-runtime/primitives': patch
---

Update the bundled undici from 6.21.0 to 6.29.2. This picks up upstream security fixes, including the limit on chained `Content-Encoding` layers (CVE-2026-22036), request/response smuggling (CVE-2026-1525), and Set-Cookie header injection (CVE-2026-9679). The `core/request.js` patch is re-based on 6.29.2 and keeps allowing `transfer-encoding`, `keep-alive`, and `upgrade` request headers.
