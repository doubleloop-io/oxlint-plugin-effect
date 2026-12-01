---
title: preserve-thrown-cause
group: Error channel
---

**Intent**: the `catch` of `Effect.try`/`tryPromise` passes on the value it receives.

```ts
// ❌ no
Effect.tryPromise({ try: () => readFile(path), catch: () => new ReadError() })

// ✅ yes
Effect.tryPromise({ try: () => readFile(path), catch: (cause) => new ReadError({ cause }) })
```

**Trigger**: the `catch` of `Effect.try`, `tryPromise` and the v3 `tryMap`/`tryMapPromise`, written inline with no parameter or with a single parameter it never reads (`(_error) => …`).

**Exemptions and blind spots**: a destructured parameter counts as read; a mapper passed by name is not inspected. A `catch` that reads the value but keeps only part of it (`new ReadError({ message: String(error) })`) loses the stack and is not reported. The forms without `catch`: see `effect-try-without-catch` (effecttsgo).

**Why**: an error built without the thrown value says that something failed but not why: the original stack and message are gone.

**Options**: none

**Fix**: none
