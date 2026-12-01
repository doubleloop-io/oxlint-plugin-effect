import { RuleTester } from "oxlint/plugins-dev"

import { noEffectPromiseRule } from "./no-effect-promise.ts"

new RuleTester().run("no-effect-promise", noEffectPromiseRule, {
    valid: [
        "const client = Effect.acquireRelease(connect, (client) => Effect.promise(() => client.close()))",
        "const closing = Effect.addFinalizer(() => Effect.promise(() => server.close()))",
        "const read = Effect.acquireUseRelease(open, use, (file) => Effect.promise(() => file.close()))",
        "const run = work.pipe(Effect.ensuring(Effect.promise(() => client.close())))",
        "const run = Effect.ensuring(work, Effect.promise(() => client.close()))",
        "const run = work.pipe(Effect.onExit(() => Effect.promise(() => client.close())))",
        "const run = Effect.onInterrupt(work, () => Effect.promise(() => request.abort()))",
        {
            code: "const credential = Effect.promise(() => authority.credentialFor(claims))",
            filename: "src/oidc/token-verifier.test.ts",
        },
        {
            code: "const credential = Effect.promise(() => authority.credentialFor(claims))",
            filename: "src/oidc/token-verifier.check.ts",
            settings: { "dl-effect": { testFiles: ["**/*.check.ts"] } },
        },
    ],
    invalid: [
        {
            code: "const connected = Effect.promise(() => client.connect())",
            errors: [{ messageId: "rejectionAsDefect" }],
        },
        {
            code: "const client = Effect.acquireRelease(Effect.promise(() => pool.connect()), (client) => Effect.promise(() => client.close()))",
            errors: [{ messageId: "rejectionAsDefect" }],
        },
        // Only the finalizer is exempt, not the work it guards.
        {
            code: "const run = Effect.ensuring(Effect.promise(() => fetch(url)), close)",
            errors: [{ messageId: "rejectionAsDefect" }],
        },
        {
            code: "const run = Effect.promise(() => fetch(url)).pipe(Effect.onExit(() => close))",
            errors: [{ messageId: "rejectionAsDefect" }],
        },
        // `testFiles` replaces the defaults, so a `.test.ts` outside the new globs is checked.
        {
            code: "const credential = Effect.promise(() => authority.credentialFor(claims))",
            filename: "src/oidc/token-verifier.test.ts",
            settings: { "dl-effect": { testFiles: ["**/*.check.ts"] } },
            errors: [{ messageId: "rejectionAsDefect" }],
        },
    ],
})
