---
'@edge-runtime/user-agent': patch
---

Return an empty result for missing or empty User-Agent headers in browser environments. Accept nullable header values in `userAgentFromString` and expose `browser.major` in the result type.
