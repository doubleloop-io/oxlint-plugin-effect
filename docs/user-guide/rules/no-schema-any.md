---
title: no-schema-any
group: Schema
---

**Intent**: a value of unknown shape is declared `Schema.Unknown`, never `Schema.Any`.

```ts
// ❌ no
const Event = Schema.Struct({ payload: Schema.Any })

// ✅ yes
const Event = Schema.Struct({ payload: Schema.Unknown })
```

**Trigger**: any reference to `Schema.Any`.

**Exemptions and blind spots**: `Schema` imported under another name.

**Why**: `Schema.Any` types the value `any`, which turns off type checking wherever it goes; `Schema.Unknown` accepts the same values and makes the code narrow them.

**Options**: none

**Fix**: suggestion that replaces it with `Schema.Unknown`
