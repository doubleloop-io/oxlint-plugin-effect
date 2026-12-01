---
"@doubleloop-io/oxlint-plugin-effect": minor
---

New rule `no-unbounded-retry`: the policy of `Effect.retry` stops after a number of attempts or some time; `while`/`until` alone retry forever. A policy the rule cannot read is not reported.
