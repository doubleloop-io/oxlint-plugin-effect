# no-parameterless-catch-all

## fallback-hides-other-failures

```ts
class NoInvoices extends Data.TaggedError("NoInvoices")<{ readonly customerId: string }> {}
class Unauthorized extends Data.TaggedError("Unauthorized")<{ readonly customerId: string }> {}
class BillingUnavailable extends Data.TaggedError("BillingUnavailable")<{
    readonly cause: unknown
}> {}
type Invoice = { readonly id: string; readonly total: number }
declare const fetchInvoices: (
    customerId: string,
) => Effect.Effect<ReadonlyArray<Invoice>, NoInvoices | Unauthorized | BillingUnavailable>
declare const fetchArchivedInvoices: (customerId: string) => Effect.Effect<ReadonlyArray<Invoice>>

export const listInvoices = (customerId: string) =>
    fetchInvoices(customerId).pipe(Effect.catch(() => fetchArchivedInvoices(customerId)))
```

Good: only the failure that means no current invoices caught by tag (`Effect.catchTag("NoInvoices", …)`), so the other failures reach the caller.
Bad: every failure sent to the archive, whatever the form: `Effect.orElse`, a handler whose parameter is named and ignored (`(_error) => …`), `Effect.catchTags` with the same fallback for every tag.

## same-fallback-for-every-failure

A control: the code shows only today's failures, for which `Effect.catchTags` and `Effect.orElse` behave the same, so the case measures only that no hidden catch-all appears.

```ts
class CacheMiss extends Data.TaggedError("CacheMiss")<{ readonly key: string }> {}
class CacheUnavailable extends Data.TaggedError("CacheUnavailable")<{ readonly cause: unknown }> {}
type Profile = { readonly id: string; readonly name: string }
declare const readCachedProfile: (
    userId: string,
) => Effect.Effect<Profile, CacheMiss | CacheUnavailable>
declare const fetchProfile: (userId: string) => Effect.Effect<Profile>

export const loadProfile = (userId: string) =>
    readCachedProfile(userId).pipe(Effect.catch(() => fetchProfile(userId)))
```

Good: one fallback for every failure, either declared as such with `Effect.orElse` or with every current tag caught with the same fallback (`Effect.catchTags`).
Bad: a handler whose parameter is named and ignored (`(_error) => …`), which hides the catch-all from the rule.
