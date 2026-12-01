---
"@doubleloop-io/oxlint-plugin-effect": minor
---

Retire three rules now covered by `@effect/tsgo`, so the two plugins do not report the same code: `service-key-matches-name` (use effecttsgo `deterministic-keys`), `try-object-form` (`effect-try-without-catch`) and `prefer-effect-fn` (`effect-fn-opportunity`). A config that names them must drop them: Oxlint rejects an unknown rule.
