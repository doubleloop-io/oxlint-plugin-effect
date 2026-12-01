---
"@doubleloop-io/oxlint-plugin-effect": minor
---

New rule `preserve-thrown-cause`: the `catch` of `Effect.try`/`tryPromise` passes on the thrown value, so the error keeps the original stack and message.
