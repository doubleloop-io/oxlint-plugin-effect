---
"@doubleloop-io/oxlint-plugin-effect": patch
---

`no-effect-promise` no longer reports `Effect.promise` in the finalizer of `Effect.ensuring`, `onExit` and `onInterrupt`, where a defect is the right outcome; the work they guard is still checked.
