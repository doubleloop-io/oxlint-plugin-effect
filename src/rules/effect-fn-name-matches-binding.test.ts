import { RuleTester } from "oxlint/plugins-dev"

import { effectFnNameMatchesBindingRule } from "./effect-fn-name-matches-binding.ts"

new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } }).run(
    "effect-fn-name-matches-binding",
    effectFnNameMatchesBindingRule,
    {
        valid: [
            'const redriveMessage = Effect.fn("DlqRedrive.redriveMessage")(function* () {})',
            'const placeOrder = Effect.fn("placeOrder")(function* () {})',
            // The last segment may be the final words of the binding.
            'const leaksViewRun = Effect.fn("Leaks.view_run")(function* () {})',
            'const leaksViewRun = Effect.fn("Leaks.run")(function* () {})',
            'const service = { findUser: Effect.fn("Users.findUser")(function* (id: string) {}) }',
            'class Users { findUser = Effect.fn("Users.findUser")(function* (id: string) {}) }',
            // Unnamed, or not assigned.
            "const findUser = Effect.fn(function* () {})",
            'export default Effect.fn("Users.findUser")(function* () {})',
            "const findUser = Effect.fn(spanName)(function* () {})",
        ],
        invalid: [
            {
                code: 'const redriveMessage = Effect.fn("DlqRedrive.redrive")(function* () {})',
                errors: [
                    {
                        messageId: "nameMismatch",
                        data: {
                            spanName: "DlqRedrive.redrive",
                            binding: "redriveMessage",
                            expected: "DlqRedrive.redriveMessage",
                        },
                        suggestions: [
                            {
                                messageId: "rename",
                                data: { expected: "DlqRedrive.redriveMessage" },
                                output: 'const redriveMessage = Effect.fn("DlqRedrive.redriveMessage")(function* () {})',
                            },
                        ],
                    },
                ],
            },
            {
                code: 'const app = Effect.fn("handleRequest")(function* () {})',
                errors: [
                    {
                        messageId: "nameMismatch",
                        suggestions: [
                            {
                                messageId: "rename",
                                data: { expected: "app" },
                                output: 'const app = Effect.fn("app")(function* () {})',
                            },
                        ],
                    },
                ],
            },
            {
                code: 'const users = { findUser: Effect.fn("Users.loadUser")(function* () {}) }',
                errors: [{ messageId: "nameMismatch" }],
            },
        ],
    },
)
