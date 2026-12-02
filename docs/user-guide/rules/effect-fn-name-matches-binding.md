---
title: effect-fn-name-matches-binding
group: Effectful functions
---

**Intent**: the span name of an `Effect.fn` ends with the name of the function, or with its final words.

```ts
// ❌ no
const redriveMessage = Effect.fn("DlqRedrive.redrive")(function* (id: MessageId) { … })

// ✅ yes
const redriveMessage = Effect.fn("DlqRedrive.redriveMessage")(function* (id: MessageId) { … })
```

**Trigger**: `Effect.fn("…")(…)` with a literal name, assigned to a variable, an object property or a class field, when the last segment of the name, after the last `.`, is neither the binding's name nor its final words. A single final word is enough: `Leaks.view_run` and `Leaks.run` both fit `leaksViewRun`, `Leaks.view` does not. The part before the last `.` is not checked.

**Exemptions and blind spots**: an unnamed `Effect.fn`, a computed name and a function not assigned to a name. A name that differs on purpose is reported all the same.

**Why**: after a rename, a span keeps its old name, and traces no longer lead to the function.

**Options**: none

**Fix**: suggestion that replaces the last segment with the binding's name
