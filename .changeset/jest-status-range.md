---
'@edge-runtime/jest-expect': patch
---

Show the expected HTTP status range in failed `toHaveStatus` assertions and omit the range label for responses with status zero. Allow TypeScript callers to assert `toHaveStatus(0)` on `Response.error()`. Type the synchronous matcher returned by `expect.toHaveStatus` and `expect.not.toHaveStatus` for nested assertions. Only status checks support this synchronous form.
