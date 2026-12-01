---
"@doubleloop-io/oxlint-plugin-effect": minor
---

New rule `no-eager-acquire`: the resource of `Effect.acquireRelease` is created inside its acquire, not before it.
