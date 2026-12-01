---
title: redacted-secret-names
group: Config and secrets
---

**Intent**: a secret read from config or declared in a schema is `Redacted`.

```ts
// ❌ no
serviceAccount: Config.schema(NonBlank, "GOOGLE_SERVICE_ACCOUNT_JSON")
const Session = Schema.Struct({ userId: UserId, accessToken: Schema.String })

// ✅ yes
serviceAccount: Config.schema(Schema.Redacted(NonBlank), "GOOGLE_SERVICE_ACCOUNT_JSON")
const Session = Schema.Struct({ userId: UserId, accessToken: Schema.Redacted(Schema.String) })
```

**Trigger**:

- a literal name read with `Config.*` that ends with `KEY`, `SECRET`, `TOKEN`, `PASSWORD`, `CREDENTIAL`, `CREDENTIALS`, `_JSON` (service account keys often travel as inline JSON), or with `DATABASE_URL`, `_DSN` or `CONNECTION_STRING` (connection strings carry the password), or that matches a `secretConfigNames` entry, when it does not go through `Config.Redacted`, the v3 `Config.redacted` (also wrapping a config, `Config.redacted(Config.string(name))`), or `Config.schema(Schema.Redacted…(…), name)`;
- a field of `Schema.Struct({…})` or `Schema.Class<X>("X")({…})` whose name is a `secretFields` entry or ends with it capitalized (`password` matches `dbPassword`), declared with a `Schema.*` constant such as `Schema.String`, also through `.pipe(…)`, `.check(…)`, `.annotate(…)`/`.annotations(…)` or `Schema.optional`/`optionalKey`/`optionalWith`/`NullOr`/`UndefinedOr`/`NullishOr`, with no `Schema.Redacted…` along the way.

**Exemptions and blind spots**: a default name with a `PUBLIC` or `PUBLISHABLE` word (`RSA_PUBLIC_KEY`, `NEXT_PUBLIC_MAPS_KEY`): a public key is meant to be seen. `_URI` alone is not a connection string: OAuth's `REDIRECT_URI` is public. A naming heuristic: secrets with other names slip through unless listed in `secretConfigNames`, non-secrets with these names must be suppressed. Fields declared with a named schema (`accessToken: AccessToken`) are not inspected; other constructors (`Schema.TaggedClass`, `Schema.TaggedStruct`, …) are not seen. `process.env` read outside `Config`: see `process-env` and `process-env-in-effect` (effecttsgo). No suggestion on the other v4 constructors, since `Config.Redacted` takes only a name, on `Config.schema`, or on Schema fields.

**Why**: a `Redacted` value does not end up in logs or `toString`.

**Options**:

- `secretFields`: default `["password", "secret", "apiKey", "accessToken", "refreshToken", "idToken"]` (no generic `token`), replaced by the configured list.
- `secretConfigNames`: default `[]`. `Config` names of the project's own secrets, added to the default endings: an entry matches the whole name or its end after `_` (`PAT` matches `GITLAB_PAT`).

**Fix**: suggestion on a `Config` name: v3 wraps the config, `Config.redacted(Config.nonEmptyString(name))`, so its check stays; v4 turns `Config.String(name)` into `Config.Redacted(name)`.
