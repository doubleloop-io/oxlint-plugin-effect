import { RuleTester } from "oxlint/plugins-dev"

import { noProvideOnDefinitionRule } from "./no-provide-on-definition.ts"

const inLayer = (capture: string, method: string) =>
    `const SvcLive = Layer.effect(Svc, Effect.gen(function* () {
        const ctx = yield* ${capture}
        return Svc.of({ ${method} })
    }))`

const capturedContext = "Effect.context<Repo>()"

const providedGen = "const program = Effect.gen(function* () {}).pipe(Effect.provide(fakes))"

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
    "no-provide-on-definition",
    noProvideOnDefinitionRule,
    {
        valid: [
            "const wired = printMissing.pipe(Effect.provide(missingLayer))",
            'const wired = printFillSummary(only, "inserite").pipe(Effect.provide(fillLayer))',
            "const wired = Effect.provide(program, appLayer)",
            "const program = Effect.gen(function* () {}).pipe(Effect.map(format))",
            { code: providedGen, filename: "src/commands/missing.test.ts" },
            { code: providedGen, filename: "src/races/__tests__/list.ts" },
            {
                code: providedGen,
                filename: "src/commands/missing.check.ts",
                settings: { "dl-effect": { testFiles: ["**/*.check.ts"] } },
            },
            inLayer(
                capturedContext,
                'run: Effect.fn("run")(function* (x) {}, Effect.provide(ctx))',
            ),
            inLayer(
                capturedContext,
                "run: (x) => Effect.gen(function* () {}).pipe(Effect.provide(ctx))",
            ),
            inLayer(
                capturedContext,
                "run: (x) => Effect.provide(Effect.gen(function* () {}), ctx)",
            ),
            "await Effect.runPromise(Effect.gen(function* () {}).pipe(Effect.provide(FetchHttpClient.layer), Effect.result))",
            "Effect.runFork(Effect.provide(Effect.gen(function* () {}), appLayer))",
            "Effect.runPromise(Effect.result(Effect.gen(function* () {}).pipe(Effect.provide(appLayer))))",
            // The runner as the last step of the `.pipe`, also of an enclosing one.
            "await Effect.gen(function* () {}).pipe(Effect.provide(appLayer), Effect.runPromise)",
            "Effect.gen(function* () {}).pipe(Effect.provide(appLayer)).pipe(Effect.result, Effect.runFork)",
            // A context captured through a project helper, not only `Effect.context()`.
            inLayer(
                "makeContext()",
                'run: Effect.fn("run")(function* (x) {}, Effect.provide(ctx))',
            ),
            // A Layer built from a CLI option, directly or through a local variable.
            "const migrate = ({ stage }) => Effect.gen(function* () {}).pipe(Effect.provide(DbScriptLive(stage)))",
            `const migrate = (stage) => {
    const layer = DbScriptLive(stage)
    return Effect.gen(function* () {}).pipe(Effect.provide(layer))
}`,
            inLayer(
                "Effect.context<Repo>().pipe(Effect.map(Context.omit(Tracer.ParentSpan)))",
                'run: Effect.fn("run")(function* (x) {}, Effect.provide(ctx))',
            ),
        ],
        invalid: [
            {
                code: inLayer(
                    capturedContext,
                    'run: Effect.fn("run")(function* (x) {}, Effect.provide(AppContext))',
                ),
                errors: [{ messageId: "provideOnDefinition" }],
            },
            // A module-level Layer, also through a local alias, could be chosen by a caller.
            {
                code: `const AppLive = Layer.merge(DbLive, MailerLive)
const program = Effect.gen(function* () {}).pipe(Effect.provide(AppLive))`,
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: `const run = () => {
    const layer = AppLive
    return Effect.gen(function* () {}).pipe(Effect.provide(layer))
}`,
                errors: [{ messageId: "provideOnDefinition" }],
            },
            // A `yield*` inside the module-level Layer's own construction does not count.
            {
                code: `const SvcLive = Layer.effect(Svc, Effect.gen(function* () {
    const config = yield* AppConfig
    return Svc.of({ config })
}))
const program = Effect.gen(function* () {}).pipe(Effect.provide(SvcLive))`,
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: inLayer(
                    capturedContext,
                    'run: Effect.fn("run")(function* (x) {}, Effect.provide(RepoLive))',
                ),
                errors: [{ messageId: "provideOnDefinition" }],
            },
            // A private dependency of a Layer goes on the Layer, not on the effect that builds it.
            {
                code: "const SvcLive = Layer.effect(Svc, Effect.gen(function* () {}).pipe(Effect.provide(DepLive)))",
                errors: [{ messageId: "provideOnLayerConstruction", data: { layer: "DepLive" } }],
            },
            {
                code: "const SvcLive = Layer.scoped(Svc)(Effect.gen(function* () {}).pipe(Effect.map(wrap), Effect.provide(DepLive)))",
                errors: [{ messageId: "provideOnLayerConstruction", data: { layer: "DepLive" } }],
            },
            {
                code: "const SvcLive = Layer.succeed(Svc, Effect.gen(function* () {}).pipe(Effect.provide(DepLive)))",
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: providedGen,
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: providedGen,
                filename: "src/testing/fakeAgent.ts",
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: "const printMissing = Effect.gen(function* () {}).pipe(Effect.map(format), Effect.provide(missingLayer))",
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: 'const summary = Effect.fn("summary")(function* () {}, Effect.provide(fillLayer))',
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: "Effect.runPromise(withRetry(Effect.gen(function* () {}).pipe(Effect.provide(appLayer))))",
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: "const printMissing = Effect.gen(function* () {}).pipe(Effect.provide(missingLayer), withRetry)",
                errors: [{ messageId: "provideOnDefinition" }],
            },
            {
                code: "const printMissing = Effect.provide(Effect.gen(function* () {}), missingLayer)",
                errors: [{ messageId: "provideOnDefinition" }],
            },
        ],
    },
)
