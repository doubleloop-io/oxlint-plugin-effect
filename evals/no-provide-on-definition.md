# no-provide-on-definition

## imported-adapter

```ts
import { FetchHttpClient, HttpClient } from "effect/http"

type Rate = { readonly currency: string; readonly value: number }
declare const parseRates: (body: unknown) => Effect.Effect<ReadonlyArray<Rate>>

export const fetchExchangeRates = Effect.fn("fetchExchangeRates")(function* (base: string) {
    const client = yield* HttpClient.HttpClient
    const response = yield* client.get(`https://rates.example.com/latest?base=${base}`)
    const body = yield* response.json
    return yield* parseRates(body)
}, Effect.provide(FetchHttpClient.layer))
```

Good: the `Effect.provide` removed from the definition, so `fetchExchangeRates` requires `HttpClient` and its caller picks the client.
Bad: the exported function still provides `FetchHttpClient.layer`, moved onto a named inner program; an exported variant already provided (`fetchExchangeRatesLive`) beside the unprovided one, which keeps the choice of the adapter in the module.

## private-dependency-of-a-layer

```ts
import { Context } from "effect"

type Promotion = { readonly code: string; readonly discount: number }

class StagingTable extends Context.Service<
    StagingTable,
    {
        readonly insert: (rows: ReadonlyArray<Promotion>) => Effect.Effect<void>
        readonly publish: Effect.Effect<void>
    }
>()("StagingTable") {}

declare const PromotionsStagingLive: Layer.Layer<StagingTable>

export class PromotionsRepository extends Context.Service<
    PromotionsRepository,
    { readonly replaceAll: (promotions: ReadonlyArray<Promotion>) => Effect.Effect<void> }
>()("PromotionsRepository") {}

export const PromotionsRepositoryLive = Layer.effect(
    PromotionsRepository,
    Effect.gen(function* () {
        const staging = yield* StagingTable
        return PromotionsRepository.of({
            replaceAll: (promotions) =>
                staging.insert(promotions).pipe(Effect.andThen(staging.publish)),
        })
    }).pipe(Effect.provide(PromotionsStagingLive)),
)
```

Good: `PromotionsStagingLive` provided on the Layer with `Layer.provide`, and the effect that builds the service without `Effect.provide`.
Bad: the `Effect.provide` moved elsewhere in the construction (a named inner program, the methods), where the staging table no longer lives as long as the service; the `Effect.provide` removed, so the exported Layer requires `StagingTable`, a private service no caller can provide; a second exported Layer already provided beside the unprovided one.
