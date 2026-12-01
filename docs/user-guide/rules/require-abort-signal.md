---
title: require-abort-signal
group: Resources and interruption
---

**Intent**: a `fetch` inside `Effect.tryPromise` passes the `AbortSignal` its callback receives.

```ts
// ❌ no
Effect.tryPromise({ try: () => fetch(url), catch: toHttpError })

// ✅ yes
Effect.tryPromise({ try: (signal) => fetch(url, { signal }), catch: toHttpError })
```

**Trigger**: a call to `fetch` (also `globalThis.fetch`, `window.fetch`) inside the inline callback of `Effect.tryPromise`, plain or as `try`, when the callback has no parameter or never reads it.

**Exemptions and blind spots**: a callback that reads its signal passes, however it uses it. A callback passed by name, and `fetch` in a helper the callback calls, are not seen. `Effect.promise` is left to [`no-effect-promise`](no-effect-promise.md). Where effecttsgo's `global-fetch` and `global-fetch-in-effect` are on (its `effect-native` preset), they report every `fetch` and ask for `HttpClient`, which handles interruption itself: following them settles this rule too.

**Why**: when the fiber is interrupted, by a timeout or a lost race, a request without the signal keeps running.

**Options**: none

**Fix**: none
