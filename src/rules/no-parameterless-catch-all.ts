import { defineRule, type ESTree } from "@oxlint/plugins"

import {
    calleeOf,
    ignoresItsArgument,
    isInlineFunction,
    memberOf,
    returnedExpression,
    type FunctionNode,
} from "../shared/effect-ast.ts"

// `catchAll` and `catchAllCause` are the Effect 3 names of `catch` and `catchCause`.
const catchAlls = new Set(["catch", "catchAll", "catchCause", "catchAllCause", "catchEager"])

const returnsEffectCall = (handler: FunctionNode, method: string) =>
    calleeOf(returnedExpression(handler), "Effect") === method

// The handlers effecttsgo already reports, in its `recommended` preset, with a more direct API:
// catch-to-ignore (`Effect.ignore`, Effect 4 names only), catch-to-or-else-succeed
// (`Effect.orElseSucceed`) and catch-all-to-map-error (`Effect.mapError`).
const isReportedByEffecttsgo = (name: string, handler: FunctionNode) => {
    if (
        (name === "catch" || name === "catchCause") &&
        memberOf(returnedExpression(handler), "Effect") === "void"
    ) {
        return true
    }
    if (name !== "catch" && name !== "catchAll") return false
    return (
        (handler.params.length === 0 && returnsEffectCall(handler, "succeed")) ||
        returnsEffectCall(handler, "fail")
    )
}

export const noParameterlessCatchAllRule = defineRule({
    meta: {
        type: "problem",
        docs: {
            description: "Forbid catch-all handlers that ignore the error they catch.",
        },
        messages: {
            swallowed:
                "`Effect.{{name}}` ignores what it catches, so it also swallows failures added later. Decide per failure of the error type: catch by tag (`Effect.catchTag`) only the failures the fallback is meant for, and let the others reach the caller. If the fallback is meant for any failure, including future ones (such as an optional source), say so with `Effect.orElse`/`Effect.orElseSucceed`.",
        },
        schema: [],
    },
    createOnce(context) {
        return {
            CallExpression(node: ESTree.CallExpression) {
                const name = calleeOf(node, "Effect")
                if (name === undefined || !catchAlls.has(name)) return
                const handler = node.arguments.at(-1)
                if (
                    isInlineFunction(handler) &&
                    ignoresItsArgument(handler, context.sourceCode) &&
                    !isReportedByEffecttsgo(name, handler)
                ) {
                    context.report({ node: handler, messageId: "swallowed", data: { name } })
                }
            },
        }
    },
})
