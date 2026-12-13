---
'@edge-runtime/jest-environment': patch
---

Install project globals in the Edge Runtime environment when Jest passes a wrapped project configuration.

Use the types exposed by `@jest/environment` so TypeScript consumers can resolve the configuration without a hoisted `@jest/types` package.
