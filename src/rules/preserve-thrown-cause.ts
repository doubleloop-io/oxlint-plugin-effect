import { defineRule } from "@oxlint/plugins"

import {
    calleeOf,
    ignoresItsArgument,
    isInlineFunction,
    propertyValue,
} from "../shared/effect-ast.ts"

// `tryMap` and `tryMapPromise` are Effect 3 only.
const tryCombinators = new Set(["try", "tryPromise", "tryMap", "tryMapPromise"])

export const preserveThrownCauseRule = defineRule({
    meta: {
        type: "problem",
        docs: {
            description:
                "The `catch` of `Effect.try`/`tryPromise` passes on the value it receives, so the error keeps the original stack and message.",
        },
        messages: {
            causeDropped:
                "The `catch` of `Effect.{{name}}` ignores the thrown value, so the error loses the original stack and message: pass it on, such as `catch: (cause) => new ReadError({ cause })`.",
        },
        schema: [],
    },
    createOnce(context) {
        return {
            CallExpression(node) {
                const name = calleeOf(node, "Effect")
                if (name === undefined || !tryCombinators.has(name)) return
                const handler = propertyValue(node.arguments.at(-1), "catch")
                if (isInlineFunction(handler) && ignoresItsArgument(handler, context.sourceCode)) {
                    context.report({ node: handler, messageId: "causeDropped", data: { name } })
                }
            },
        }
    },
})
