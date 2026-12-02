---
title: no-unbounded-retry
group: Error channel
---

**Intent**: a retry policy stops, after a number of attempts or after some time.

```ts
// ❌ no
Effect.retry({
    while: Predicate.isTagged("RateLimited"),
    schedule: Schedule.exponential("1 second"),
})

// ✅ yes
Effect.retry({
    while: Predicate.isTagged("RateLimited"),
    schedule: Schedule.exponential("1 second").pipe(Schedule.intersect(Schedule.recurs(5))),
})
```

**Trigger**: the policy of `Effect.retry` and `Effect.retryOrElse` when it is known never to stop: options with `while` or `until` but neither `times` nor `schedule`, or a schedule built only from `Schedule` constructors that never stop (`exponential`, `spaced`, `fixed`, `fibonacci`, `forever`, …). Bounds are `times`, `Schedule.recurs`, `during`, `upTo`, the v3 `recurUpTo` and the v4 `once`; they hold through `intersect`/`compose` (v4 `max`), but a `union`/`either`/`andThen` (v4 `min`/`concat`) is bounded only if every schedule is. Constants of the same file, and `pipe`/`.pipe(…)` chains, are followed.

**Exemptions and blind spots**: a policy the rule cannot read, such as a schedule imported from another module, built by a function of your own or spread from an object, is not reported, so the rule's silence does not mean the policy stops. `whileInput`/`untilInput` are not bounds. `whileOutput`/`untilOutput` are not read: a predicate on the delay or the count often stops the schedule, so a policy that goes through them is not reported.

**Why**: a failure that does not go away is retried forever: the program hangs, a Lambda until its timeout, and the error never reaches the code that handles it.

**Options**: none

**Fix**: none
