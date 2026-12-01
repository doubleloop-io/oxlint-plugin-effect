import { RuleTester } from "oxlint/plugins-dev"

import { noEagerAcquireRule } from "./no-eager-acquire.ts"

new RuleTester().run("no-eager-acquire", noEagerAcquireRule, {
    valid: [
        "const client = Effect.acquireRelease(Effect.sync(() => new MongoClient(url)), (c) => Effect.promise(() => c.close()))",
        "const client = Effect.acquireRelease(connect(url), (c) => close(c))",
        "const client = Effect.acquireRelease(Effect.tryPromise(() => pool.connect()), (c) => Effect.promise(() => c.release()))",
        "const file = Effect.acquireUseRelease(Effect.sync(() => openSync(path)), use, (fd) => Effect.sync(() => closeSync(fd)))",
        // An Effect built by another combinator acquires when it runs.
        "const client = Effect.acquireRelease(Effect.succeed(Effect.sync(() => new Client())), release)",
        'const marker = Effect.acquireRelease(Effect.succeed(undefined), () => Effect.log("done"))',
        // The pipeable form has no acquire argument.
        "const scoped = acquire.pipe(Effect.acquireRelease(release))",
    ],
    invalid: [
        {
            code: "const client = new MongoClient(url); const scoped = Effect.acquireRelease(Effect.succeed(client), (c) => Effect.promise(() => c.close()))",
            errors: [{ messageId: "eagerAcquire", data: { name: "acquireRelease" } }],
        },
        {
            code: "const scoped = Effect.acquireRelease(Effect.succeed(new MongoClient(url)), (c) => Effect.promise(() => c.close()))",
            errors: [{ messageId: "eagerAcquire", data: { name: "acquireRelease" } }],
        },
        {
            code: "const scoped = Effect.acquireRelease(Effect.sync(() => client), (c) => Effect.promise(() => c.close()))",
            errors: [{ messageId: "eagerAcquire", data: { name: "acquireRelease" } }],
        },
        {
            code: "const scoped = Effect.acquireUseRelease(Effect.succeed(openSync(path)), use, (fd) => Effect.sync(() => closeSync(fd)))",
            errors: [{ messageId: "eagerAcquire", data: { name: "acquireUseRelease" } }],
        },
    ],
})
