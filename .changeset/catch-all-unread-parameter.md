---
"@doubleloop-io/oxlint-plugin-effect": minor
---

`no-parameterless-catch-all` also reports a handler whose single parameter is never read (`(_error) => …`) and the v3 `catchAllCause`, and leaves to `@effect/tsgo` the handlers it already reports in its `recommended` preset: `catch`/`catchCause` returning `Effect.void` (`catch-to-ignore`), `catch`/`catchAll` without a parameter returning `Effect.succeed(…)` (`catch-to-or-else-succeed`) and returning `Effect.fail(…)` (`catch-all-to-map-error`).
