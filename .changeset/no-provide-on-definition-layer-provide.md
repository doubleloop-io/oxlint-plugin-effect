---
"@doubleloop-io/oxlint-plugin-effect": patch
---

`no-provide-on-definition` names `Layer.provide` when `Effect.provide` sits on the effect that builds a Layer (`Layer.effect`, `Layer.scoped`): `Layer.effect(Tag, effect).pipe(Layer.provide(dep))` keeps the dependency alive as long as the service.
