---
'@edge-runtime/cookies': patch
---

Don't percent-decode cookie values into control characters. A `Cookie` value such as `a%0D%0AX-Injected:%20yes` used to be decoded into a string containing a real CR/LF, which could break or split a response header if an app copied the value into one. Such values are now returned exactly as the client sent them.
