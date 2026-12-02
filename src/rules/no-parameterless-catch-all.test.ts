import { RuleTester } from "oxlint/plugins-dev"

import { noParameterlessCatchAllRule } from "./no-parameterless-catch-all.ts"

new RuleTester().run("no-parameterless-catch-all", noParameterlessCatchAllRule, {
    valid: [
        "const main = program.pipe(Effect.catch((error) => report(error)))",
        "const main = program.pipe(Effect.catchAll(({ message }) => Effect.logWarning(message)))",
        'const skipped = program.pipe(Effect.catchTag("AgentTimeout", () => Effect.succeed(skip)))',
        "const fallback = program.pipe(Effect.orElseSucceed(() => defaults))",
        "const fallback = program.pipe(Effect.orElse(() => fetchFromSource(id)))",
        "const quiet = program.pipe(Effect.ignore)",
        // Reported by effecttsgo: catch-to-or-else-succeed, catch-all-to-map-error.
        "const fallback = program.pipe(Effect.catch(() => Effect.succeed(defaults)))",
        "const fallback = program.pipe(Effect.catchAll(() => Effect.succeed(defaults)))",
        "const failed = program.pipe(Effect.catch(() => Effect.fail(new LoadError())))",
        "const failed = program.pipe(Effect.catchAll((_error) => Effect.fail(new LoadError())))",
    ],
    invalid: [
        {
            code: "const fallback = program.pipe(Effect.catch(() => fetchFromArchive(id)))",
            errors: [{ messageId: "swallowed", data: { name: "catch" } }],
        },
        {
            code: "const fallback = program.pipe(Effect.catch((_error) => Effect.succeed(defaults)))",
            errors: [{ messageId: "swallowed", data: { name: "catch" } }],
        },
        {
            code: "const fallback = program.pipe(Effect.catchAll((error) => fetchFromArchive(id)))",
            errors: [{ messageId: "swallowed", data: { name: "catchAll" } }],
        },
        {
            // effecttsgo's catch-to-ignore reports these only when the effect succeeds with `void`.
            code: "const quiet = Effect.catch(program, () => Effect.void)",
            errors: [{ messageId: "swallowed", data: { name: "catch" } }],
        },
        {
            code: "const quiet = program.pipe(Effect.catchCause(function () { return Effect.void }))",
            errors: [{ messageId: "swallowed", data: { name: "catchCause" } }],
        },
        {
            code: "const quiet = program.pipe(Effect.catch((_error) => Effect.void))",
            errors: [{ messageId: "swallowed", data: { name: "catch" } }],
        },
        {
            code: "const quiet = program.pipe(Effect.catchAll(() => Effect.void))",
            errors: [{ messageId: "swallowed", data: { name: "catchAll" } }],
        },
        {
            code: "const quiet = program.pipe(Effect.catchAllCause(() => Effect.void))",
            errors: [{ messageId: "swallowed", data: { name: "catchAllCause" } }],
        },
        {
            code: 'const quiet = program.pipe(Effect.catchCause(() => Effect.logWarning("failed")))',
            errors: [{ messageId: "swallowed", data: { name: "catchCause" } }],
        },
        {
            code: "const fallback = Effect.catchEager(program, () => { const value = defaults; return Effect.succeed(value) })",
            errors: [{ messageId: "swallowed", data: { name: "catchEager" } }],
        },
    ],
})
