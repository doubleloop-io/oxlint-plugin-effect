import { defineRule, type ESTree } from "@oxlint/plugins"

import {
    calleeOf,
    ignoresItsArgument,
    isInlineFunction,
    memberOf,
    propertyValue,
    type FunctionNode,
} from "../shared/effect-ast.ts"

const isFetch = (node: ESTree.CallExpression) =>
    (node.callee.type === "Identifier" && node.callee.name === "fetch") ||
    memberOf(node.callee, "globalThis") === "fetch" ||
    memberOf(node.callee, "window") === "fetch"

// `Effect.tryPromise(evaluate)` and `Effect.tryPromise({ try: evaluate, catch })`: the function
// that receives the `AbortSignal`.
const isTryPromiseEvaluate = (fn: FunctionNode) => {
    let call: ESTree.Node | null = fn.parent
    if (call?.type === "Property") call = call.parent?.parent ?? null
    if (call?.type !== "CallExpression" || calleeOf(call, "Effect") !== "tryPromise") return false
    const [argument] = call.arguments
    return argument === fn || propertyValue(argument, "try") === fn
}

export const requireAbortSignalRule = defineRule({
    meta: {
        type: "problem",
        docs: {
            description:
                "A `fetch` inside `Effect.tryPromise` passes the `AbortSignal` the callback receives.",
        },
        messages: {
            signalIgnored:
                "This `fetch` ignores the `AbortSignal` that `Effect.tryPromise` passes to its callback, so an interrupted fiber (a timeout, a lost race) leaves the request running: `try: (signal) => fetch(url, { signal })`.",
        },
        schema: [],
    },
    createOnce(context) {
        return {
            CallExpression(node) {
                if (!isFetch(node)) return
                for (
                    let current: ESTree.Node | null = node.parent;
                    current;
                    current = current.parent
                ) {
                    if (!isInlineFunction(current)) continue
                    if (!isTryPromiseEvaluate(current)) continue
                    if (ignoresItsArgument(current, context.sourceCode)) {
                        context.report({ node, messageId: "signalIgnored" })
                    }
                    return
                }
            },
        }
    },
})
