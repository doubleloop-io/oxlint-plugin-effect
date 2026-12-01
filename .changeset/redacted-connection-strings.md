---
"@doubleloop-io/oxlint-plugin-effect": minor
---

`redacted-secret-names` also recognizes connection strings (`DATABASE_URL`, `_DSN`, `CONNECTION_STRING`), skips public keys (`PUBLIC`, `PUBLISHABLE`), suggests the redacted form of a `Config` read (v3 `Config.redacted(…)` around the config, v4 `Config.Redacted(name)` for `Config.String`), and takes a `secretConfigNames` option for the project's own secret names.
