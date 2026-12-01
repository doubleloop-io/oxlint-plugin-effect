import { RuleTester } from "oxlint/plugins-dev"

import { preserveThrownCauseRule } from "./preserve-thrown-cause.ts"

new RuleTester().run("preserve-thrown-cause", preserveThrownCauseRule, {
    valid: [
        "const read = Effect.tryPromise({ try: () => readFile(path), catch: (cause) => new ReadError({ cause }) })",
        "const parse = Effect.try({ try: () => JSON.parse(text), catch: (error) => new ParseError({ message: String(error) }) })",
        "const parse = Effect.try({ try: () => JSON.parse(text), catch: ({ message }) => new ParseError({ message }) })",
        // A named mapper is not inspected.
        "const read = Effect.tryPromise({ try: () => readFile(path), catch: toReadError })",
        // Without `catch` the failure keeps the thrown value as its cause.
        "const read = Effect.tryPromise(() => readFile(path))",
        // Effect 3.
        "const user = Effect.tryMapPromise(id, { try: (id) => load(id), catch: (cause) => new LoadError({ cause }) })",
    ],
    invalid: [
        {
            code: "const read = Effect.tryPromise({ try: () => readFile(path), catch: () => new ReadError() })",
            errors: [{ messageId: "causeDropped", data: { name: "tryPromise" } }],
        },
        {
            code: 'const parse = Effect.try({ try: () => JSON.parse(text), catch: (_error) => new ParseError({ reason: "INVALID" }) })',
            errors: [{ messageId: "causeDropped", data: { name: "try" } }],
        },
        {
            code: "const parse = Effect.try({ try: () => JSON.parse(text), catch: function () { return new ParseError() } })",
            errors: [{ messageId: "causeDropped", data: { name: "try" } }],
        },
        {
            code: "const user = program.pipe(Effect.tryMap({ try: decode, catch: () => new DecodeError() }))",
            errors: [{ messageId: "causeDropped", data: { name: "tryMap" } }],
        },
    ],
})
