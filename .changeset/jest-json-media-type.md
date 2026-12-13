---
'@edge-runtime/jest-expect': patch
---

Match the `application/json` media type case-insensitively in `toHaveJSONBody`, ignore parameters and show JSON values when negated assertions fail.

Type `toHaveJSONBody` and `toHaveTextBody` assertions as returning `Promise<void>` so callers can await or return them.
