---
title: no-parameterless-catch-all
group: Error channel
---

**Intent**: errors are caught by tag; a fallback that ignores the error is spelled `orElseSucceed`/`orElse`, never a catch-all with an ignored parameter.

```ts
// ❌ no
Effect.catch(() => fetchFromArchive(id))
Effect.catchAll((_error) => Effect.succeed([]))

// ✅ yes
Effect.catchTag("NotFound", () => fetchFromArchive(id))
Effect.catchTag(["ParseError", "ReservedPortError"], () => Effect.succeed(3000))

// ✅ yes: every failure truly means the same fallback
Effect.orElse(() => fetchFromArchive(id))
```

**Trigger**: `Effect.catch`, `catchAll`, `catchCause`, `catchAllCause` and `catchEager` with an inline handler that has no parameter, or a single parameter it never reads (`(_error) => …`). A handler returning `Effect.void` is reported too: effecttsgo's `catch-to-ignore` reports it only when the effect succeeds with `void`, a type this rule cannot see, so with both tools that case gets two reports.

**Exemptions and blind spots**: the handlers effecttsgo reports with a more direct API in its `recommended` preset: `catch`/`catchAll` without a parameter returning `Effect.succeed(…)` (`catch-to-or-else-succeed`), `catch`/`catchAll` returning `Effect.fail(…)` (`catch-all-to-map-error`). A destructured parameter counts as read. A handler passed by name. A catch-all that discriminates on `_tag` by hand: see [`anti-slop-no-manual-effect-error-tag`](anti-slop-no-manual-effect-error-tag.md) and `catch-all-tag-dispatch-to-catch-tag` (effecttsgo).

**Why**: a catch-all that ignores its parameter also swallows the errors added later, which `catchTag` would leave visible in the type.

**Options**: none

**Fix**: none
