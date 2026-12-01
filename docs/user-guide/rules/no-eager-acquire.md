---
title: no-eager-acquire
group: Resources and interruption
---

**Intent**: the resource of `Effect.acquireRelease` is created inside its acquire.

```ts
// ❌ no
const client = new MongoClient(url)
Effect.acquireRelease(Effect.succeed(client), (c) => Effect.promise(() => c.close()))

// ✅ yes
Effect.acquireRelease(
    Effect.sync(() => new MongoClient(url)),
    (c) => Effect.promise(() => c.close()),
)
```

**Trigger**: the acquire of `Effect.acquireRelease` and `acquireUseRelease`, data-first, when it is `Effect.succeed` of a variable, a property, a `new` or a call that is not an `Effect.*` combinator, or `Effect.sync` returning a variable or a property.

**Exemptions and blind spots**: the pipeable form, whose acquire is the piped Effect, and an acquire held in a variable. A resource created outside and passed through another function is not seen.

**Why**: if the fiber is interrupted before the acquire runs, a resource created outside it stays open with no release.

**Options**: none

**Fix**: none
