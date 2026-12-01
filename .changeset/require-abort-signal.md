---
"@doubleloop-io/oxlint-plugin-effect": minor
---

New rule `require-abort-signal`: a `fetch` inside `Effect.tryPromise` passes the `AbortSignal` the callback receives, so an interrupted fiber cancels the request.
