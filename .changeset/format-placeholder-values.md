---
'@edge-runtime/format': patch
---

Format symbols as `NaN` for numeric placeholders and inspect objects without a usable string conversion for `%s`. Preserve exceptions from custom conversion methods.

Preserve negative zero after numeric conversion and recognize hexadecimal prefixes in `%i` as Node.js does.

Inspect non-string arguments after the format string so symbols print without throwing, bigints keep their suffix, and functions display by name. Preserve negative zero in inspected values, including floating-point arrays, and `%s`.

Consume the CSS argument for `%c` without printing it so later placeholders use the correct values.

Avoid reading the inspector getter again when `%s` falls back to object inspection.
