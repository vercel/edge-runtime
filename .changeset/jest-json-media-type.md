---
'@edge-runtime/jest-expect': patch
---

Match the `application/json` media type case-insensitively in `toHaveJSONBody`, ignore parameters and use Jest to display JSON values and nested matchers in failed assertions.

Type `toHaveJSONBody` and `toHaveTextBody` assertions as returning `Promise<void>` so callers can await or return them.

Respect Jest custom equality testers when comparing JSON and text bodies. Show expected substrings and patterns in text body assertion failures.

Register and type the matchers for `expect` imported from `@jest/globals`, including when Jest runs with `injectGlobals: false`.

Reject asynchronous body matchers in synchronous equality checks, where negated assertions could pass regardless of the body. Allow nested status checks with imported and global `expect`.
