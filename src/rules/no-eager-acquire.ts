import { defineRule, type ESTree } from "@oxlint/plugins"

import { calleeOf, isInlineFunction, returnedExpression } from "../shared/effect-ast.ts"

// The data-first forms, whose first argument is the acquire.
const acquiringCombinators = new Set(["acquireRelease", "acquireUseRelease"])

// A value that exists before the acquire runs: a variable or a property read, or an object
// built while the program is assembled, not when it runs.
const isEagerValue = (node: ESTree.Node | null | undefined) =>
    (node?.type === "Identifier" && node.name !== "undefined") ||
    node?.type === "MemberExpression" ||
    node?.type === "NewExpression" ||
    (node?.type === "CallExpression" && calleeOf(node, "Effect") === undefined)

// `Effect.succeed(client)`, `Effect.succeed(new Client(url))`, `Effect.sync(() => client)`.
const eagerResource = (acquire: ESTree.Node | undefined) => {
    if (acquire?.type !== "CallExpression") return undefined
    const [argument] = acquire.arguments
    switch (calleeOf(acquire, "Effect")) {
        case "succeed":
            return isEagerValue(argument) ? argument : undefined
        case "sync": {
            if (!isInlineFunction(argument)) return undefined
            const value = returnedExpression(argument)
            return value?.type === "Identifier" || value?.type === "MemberExpression"
                ? value
                : undefined
        }
        default:
            return undefined
    }
}

export const noEagerAcquireRule = defineRule({
    meta: {
        type: "problem",
        docs: {
            description:
                "Create the resource of `Effect.acquireRelease` inside its acquire, not before it.",
        },
        messages: {
            eagerAcquire:
                "The resource exists before `Effect.{{name}}` acquires it, so an interruption before the acquire leaves it open without its release: create it inside the acquire, such as `Effect.sync(() => new Client(url))` or `Effect.tryPromise(() => connect(url))`.",
        },
        schema: [],
    },
    createOnce(context) {
        return {
            CallExpression(node) {
                const name = calleeOf(node, "Effect")
                if (name === undefined || !acquiringCombinators.has(name)) return
                const resource = eagerResource(node.arguments[0])
                if (resource !== undefined) {
                    context.report({ node: resource, messageId: "eagerAcquire", data: { name } })
                }
            },
        }
    },
})
