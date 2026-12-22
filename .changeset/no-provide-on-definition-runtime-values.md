---
"@doubleloop-io/oxlint-plugin-effect": patch
---

`no-provide-on-definition` no longer reports a Layer or context that exists only while the program runs: built from a parameter, as in a CLI command `({ stage }) => Effect.gen(…).pipe(Effect.provide(DbLive(stage)))`, or obtained with any `yield*`, not only `Effect.context()`, also through a local variable. A local alias of a module-level Layer is still reported.
