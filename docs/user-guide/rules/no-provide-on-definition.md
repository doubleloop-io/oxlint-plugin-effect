---
title: no-provide-on-definition
group: Services and Layers
---

**Intent**: a program does not provide its own Layers; its caller does.

```ts
// ❌ no
const printMissing = Effect.gen(function* () { … }).pipe(Effect.provide(missingLayer))

// ✅ yes: the program stays unprovided, its caller provides
const printMissing = Effect.gen(function* () { … })
Missing: () => printMissing.pipe(Effect.provide(missingLayer)),
```

**Trigger**: `Effect.provide` applied to `Effect.gen(…)` or to `Effect.fn(…)(…)`, in all three forms: with `.pipe`, as an `Effect.fn` pipeable, data-first.

**Exemptions and blind spots**: test files. A program passed directly to `Effect.run*`, also through `.pipe(…)` or data-first `Effect.*` combinators (`Effect.runPromise(Effect.gen(…).pipe(Effect.provide(layer), Effect.result))`), or run by the last step of its `.pipe` (`Effect.gen(…).pipe(Effect.provide(layer), Effect.runPromise)`): it is already being dispatched; through any other function it is still reported. A Layer or context that exists only while the program runs, so no caller further up could choose it: one built from a parameter (`({ stage }) => Effect.gen(…).pipe(Effect.provide(DbLive(stage)))`, a CLI command), one obtained with `yield*` (`const ctx = yield* Effect.context<R>()` or a helper such as `yield* contextWithoutSpan()`, handed back to a method of the Layer being built), also through a local variable built from one of them. A local alias of a module-level Layer (`const layer = AppLive`) is still reported. Blind spot: an application function that builds a Layer from its own parameter (`(order) => …pipe(Effect.provide(MailerLive(order.region)))`) is not reported, although its callers cannot swap the adapter. `provide` on a named program is allowed; `strict-effect-provide` (effecttsgo) reports it too.

**Why**: a program that provides its own Layers can no longer be wired to different adapters by its caller. Inside a Layer, a dependency provided on the effect that builds the service lives only while the service is built, and its finalizers run before the service is used: provide it on the Layer, `Layer.effect(Tag, effect).pipe(Layer.provide(dep))`.

**Options**:

- `testFiles`: shared setting, see [Shared settings](../shared-settings.md).

**Fix**: none
