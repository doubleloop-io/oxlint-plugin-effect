import { RuleTester } from "oxlint/plugins-dev"

import { requireAbortSignalRule } from "./require-abort-signal.ts"

new RuleTester().run("require-abort-signal", requireAbortSignalRule, {
    valid: [
        "const load = Effect.tryPromise({ try: (signal) => fetch(url, { signal }), catch: toHttpError })",
        "const load = Effect.tryPromise((signal) => fetch(url, { signal }))",
        // The signal is read: how it reaches the request is not checked.
        "const load = Effect.tryPromise({ try: (signal) => fetch(url, withSignal(init, signal)), catch: toHttpError })",
        // Not a `fetch`, or not inside `Effect.tryPromise`.
        "const load = Effect.tryPromise({ try: () => readFile(path), catch: toReadError })",
        "const load = () => fetch(url)",
        "const load = Effect.promise(() => fetch(url))",
    ],
    invalid: [
        {
            code: "const load = Effect.tryPromise({ try: () => fetch(url), catch: toHttpError })",
            errors: [{ messageId: "signalIgnored" }],
        },
        {
            code: "const load = Effect.tryPromise(() => fetch(url))",
            errors: [{ messageId: "signalIgnored" }],
        },
        {
            code: "const load = Effect.tryPromise({ try: (_signal) => globalThis.fetch(url), catch: toHttpError })",
            errors: [{ messageId: "signalIgnored" }],
        },
        {
            code: "const load = Effect.tryPromise({ try: async () => { const response = await fetch(url); return response.json() }, catch: toHttpError })",
            errors: [{ messageId: "signalIgnored" }],
        },
    ],
})
