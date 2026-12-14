---
'@edge-runtime/primitives': minor
---

Support named imports from `@edge-runtime/primitives` and the `@edge-runtime/primitives/load` entry point in native ES modules.
Include a matching TypeScript declaration for the native default export without requiring synthetic default imports. TypeScript callers can also call `load()` without supplying an empty context.
