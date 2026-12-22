# @doubleloop-io/oxlint-plugin-effect

## 0.2.1

### Patch Changes

- [`90e5a68`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/90e5a68deae7271082685ed36fefc1b65bf3568b) Thanks [@matteo-meneguzzi](https://github.com/matteo-meneguzzi)! - `no-provide-on-definition` names `Layer.provide` when `Effect.provide` sits on the effect that builds a Layer (`Layer.effect`, `Layer.scoped`): `Layer.effect(Tag, effect).pipe(Layer.provide(dep))` keeps the dependency alive as long as the service.

- [`b8419c7`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/b8419c739cc7960209539edca6f3dab3ae12f39b) Thanks [@matteo-meneguzzi](https://github.com/matteo-meneguzzi)! - `no-provide-on-definition` no longer reports a program run by the last step of its `.pipe`, as in `Effect.gen(…).pipe(Effect.provide(layer), Effect.runPromise)`: like a program passed to `Effect.runPromise(…)`, it is being dispatched.

- [`70ce9c7`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/70ce9c770e6002ffb3fc54907a1832e413edc7d5) Thanks [@matteo-meneguzzi](https://github.com/matteo-meneguzzi)! - `no-provide-on-definition` no longer reports a Layer or context that exists only while the program runs: built from a parameter, as in a CLI command `({ stage }) => Effect.gen(…).pipe(Effect.provide(DbLive(stage)))`, or obtained with any `yield*`, not only `Effect.context()`, also through a local variable. A local alias of a module-level Layer is still reported.

- [`1d5d441`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/1d5d44127b88beb1ac95ca1dcfc1369f597fd462) Thanks [@matteo-meneguzzi](https://github.com/matteo-meneguzzi)! - `service-built-with-of` skips test files (the `testFiles` setting): a test double beside the Layer that names its service is no longer reported.

## 0.2.0

### Minor Changes

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - `no-parameterless-catch-all` also reports a handler whose single parameter is never read (`(_error) => …`) and the v3 `catchAllCause`, and leaves to `@effect/tsgo` the handlers it already reports in its `recommended` preset: `catch`/`catchAll` without a parameter returning `Effect.succeed(…)` (`catch-to-or-else-succeed`) and returning `Effect.fail(…)` (`catch-all-to-map-error`).

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - New rule `effect-fn-name-matches-binding`: the span name of an `Effect.fn` ends with the name of the variable or property it is assigned to, with a suggestion that renames it.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - New rule `no-eager-acquire`: the resource of `Effect.acquireRelease` is created inside its acquire, not before it.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - New rule `no-schema-any`: `Schema.Unknown`, not `Schema.Any`, with a suggestion that replaces it.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - New rule `no-unbounded-retry`: the policy of `Effect.retry` stops after a number of attempts or some time; `while`/`until` alone retry forever. A policy the rule cannot read is not reported.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - New rule `preserve-thrown-cause`: the `catch` of `Effect.try`/`tryPromise` passes on the thrown value, so the error keeps the original stack and message.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - `redacted-secret-names` also recognizes connection strings (`DATABASE_URL`, `_DSN`, `CONNECTION_STRING`), skips public keys (`PUBLIC`, `PUBLISHABLE`), suggests the redacted form of a `Config` read (v3 `Config.redacted(…)` around the config, v4 `Config.Redacted(name)` for `Config.String`), and takes a `secretConfigNames` option for the project's own secret names.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - New rule `require-abort-signal`: a `fetch` inside `Effect.tryPromise` passes the `AbortSignal` the callback receives, so an interrupted fiber cancels the request.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - Retire three rules now covered by `@effect/tsgo`, so the two plugins do not report the same code: `service-key-matches-name` (use effecttsgo `deterministic-keys`), `try-object-form` (`effect-try-without-catch`) and `prefer-effect-fn` (`effect-fn-opportunity`). A config that names them must drop them: Oxlint rejects an unknown rule.

### Patch Changes

- [#54](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/54) [`25b2ee2`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/25b2ee20d59643f145bcaa8a7a47df968d2ae678) Thanks [@mbarto](https://github.com/mbarto)! - `no-parameterless-catch-all` asks to decide per failure of the error type: catch by tag only the failures the fallback is meant for, and use `Effect.orElse`/`Effect.orElseSucceed` only when the fallback is meant for any failure, future ones included.

- [#53](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/53) [`aa8c184`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/aa8c1845b82c28fe7d44b6ff4ae3d437e736820b) Thanks [@mbarto](https://github.com/mbarto)! - `no-manual-discriminant-construction` names the constructors of Effect's own types for a literal with their `_tag`: `Option.some`/`Option.none`, `Result.succeed`/`Result.fail` (not `Exit`, the outcome of running an effect), `Either.left`/`Either.right`, instead of pointing to a union of one's own.

- [#59](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/59) [`ad20d80`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/ad20d803745df6929c91fb63653e633b21d5fd6c) Thanks [@mbarto](https://github.com/mbarto)! - `no-effect-promise` no longer reports `Effect.promise` in the finalizer of `Effect.ensuring`, `onExit` and `onInterrupt`, where a defect is the right outcome; the work they guard is still checked.

- [#50](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/50) [`41c836b`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/41c836b96bfdef291a822088f5c356c95fb0937d) Thanks [@mbarto](https://github.com/mbarto)! - `no-effect-return-type` points to `satisfies` for keeping a returned value checked against a named type once the annotation is gone.

- [#50](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/50) [`5381ab6`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/5381ab686a22e439c645bc0ebc39bdccd77c1fe7) Thanks [@mbarto](https://github.com/mbarto)! - `no-inline-yield-star` gives its own hint when the `yield*` sits on the right of `??`, `&&`, `||` or a short-circuit assignment (`??=` and the like): keep the `yield*` where it is and move the surrounding expression into a named effect that transforms the result with `Effect.map`, and keep the operator in the expression rather than in an effect combinator such as `Effect.flatMap`.

## 0.1.2

### Patch Changes

- [#42](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/42) [`00de7c6`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/00de7c6780be261181bd49e34c183f020733754f) Thanks [@iacoware](https://github.com/iacoware)! - `no-inline-yield-star` adds a hint when the `yield*` sits inside a larger conditional branch, where binding it first would run it unconditionally: extract the effect into a named function and transform its result inside it (`Effect.map`), so the branch is a single `yield*`.

- [#41](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/41) [`a71cd0f`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/a71cd0fbcc82be7e9961550ec4924ae483b64016) Thanks [@iacoware](https://github.com/iacoware)! - `no-inline-yield-star` autofix names a `const` whose name is taken after the object it is read from (`reader.rows` → `readerRows`, `Effect.scope` → `effectScope`) before falling back to a numeric suffix.

- [#39](https://github.com/doubleloop-io/oxlint-plugin-effect/pull/39) [`469f03d`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/469f03d1eb92126a918d8cf456e8483b05c4fdd9) Thanks [@d4v1d82](https://github.com/d4v1d82)! - Prevent `no-inline-yield-star` autofixes from generating duplicate `const` bindings when multiple statements in the same generator extract the same base name.

## 0.1.1

### Patch Changes

- [`2c67281`](https://github.com/doubleloop-io/oxlint-plugin-effect/commit/2c672814db1d169752d04295374001b935b785f5) Thanks [@iacoware](https://github.com/iacoware)! - The documentation has a website, now the package homepage: https://doubleloop-io.github.io/oxlint-plugin-effect/

    - The rule catalog moves from `RULES.md`, no longer in the package, to one file per rule in `docs/user-guide/rules/`; the guide ships in the package.
    - The README becomes the essential guide and links to the website.
    - New Troubleshooting page.
    - Improve rules documentation.

## 0.1.0

First stable release.

- 30 rules for Effect code, grouped by topic in [`docs/user-guide/rules.md`](docs/user-guide/rules.md): error channel, tagged values, services and Layers, runtime and entry point, design and boundaries, effectful functions, code shape, Schema, config and secrets. Three are absorbed from [`dmmulroy/anti-slop`](https://github.com/dmmulroy/anti-slop).
- An `all` preset that enables every rule at `warn`, for `oxlint.config.ts` and `.oxlintrc.json`.
- Shared settings under `settings["dl-effect"]`: `entryFiles`, `testFiles`, `discriminants`.
- Written for Effect 4; rules also recognize the Effect 3 name of the same API.
- Requires Node `^22.20.0 || >=24.8.0` and oxlint `^1.82.0`.
