---
"@doubleloop-io/oxlint-plugin-effect": patch
---

`no-provide-on-definition` no longer reports a program run by the last step of its `.pipe`, as in `Effect.gen(…).pipe(Effect.provide(layer), Effect.runPromise)`: like a program passed to `Effect.runPromise(…)`, it is being dispatched.
