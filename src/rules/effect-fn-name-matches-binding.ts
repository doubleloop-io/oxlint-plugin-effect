import { defineRule, type ESTree } from "@oxlint/plugins"

import { calleeOf } from "../shared/effect-ast.ts"
import { isStringLiteral } from "../shared/tagged-values.ts"

// `Effect.fn("Orders.place")(function* () { … })`: the span name of a named `Effect.fn`.
const spanNameOf = (node: ESTree.Node | null | undefined) => {
    if (node?.type !== "CallExpression" || node.callee.type !== "CallExpression") return undefined
    if (calleeOf(node.callee, "Effect") !== "fn") return undefined
    const [name] = node.callee.arguments
    return isStringLiteral(name) ? name : undefined
}

const bindingName = (node: ESTree.Node | null): string | undefined => {
    if (node?.type === "VariableDeclarator" && node.id.type === "Identifier") return node.id.name
    if (
        (node?.type === "Property" || node?.type === "PropertyDefinition") &&
        !node.computed &&
        node.key.type === "Identifier"
    ) {
        return node.key.name
    }
    return undefined
}

// `leaksViewRun` → leaks, view, run; `view_run` → view, run.
const wordsOf = (name: string) =>
    name
        .replace(/([a-z0-9])([A-Z])/gu, "$1 $2")
        .toLowerCase()
        .split(/[^a-z0-9]+/u)
        .filter((word) => word !== "")

// The last segment of the span name is the binding, or its final words: `Leaks.view_run` fits
// `leaksViewRun`.
const fitsBinding = (segment: string, binding: string) => {
    const segmentWords = wordsOf(segment)
    const bindingWords = wordsOf(binding)
    if (segmentWords.length === 0 || segmentWords.length > bindingWords.length) return false
    const tail = bindingWords.slice(bindingWords.length - segmentWords.length)
    return tail.every((word, index) => word === segmentWords[index])
}

export const effectFnNameMatchesBindingRule = defineRule({
    meta: {
        type: "suggestion",
        docs: {
            description:
                "The last segment of an `Effect.fn` span name matches the variable or property it is assigned to.",
        },
        hasSuggestions: true,
        messages: {
            nameMismatch:
                'The span `{{spanName}}` does not end with `{{binding}}`, the name the function is called by, so traces show a name the code does not have: use `"{{expected}}"`.',
            rename: 'Rename the span to `"{{expected}}"`.',
        },
        schema: [],
    },
    createOnce(context) {
        return {
            CallExpression(node) {
                const name = spanNameOf(node)
                const binding = bindingName(node.parent)
                if (name === undefined || binding === undefined) return
                const spanName = name.value
                const dot = spanName.lastIndexOf(".")
                if (fitsBinding(spanName.slice(dot + 1), binding)) return
                const expected = `${spanName.slice(0, dot + 1)}${binding}`
                context.report({
                    node: name,
                    messageId: "nameMismatch",
                    data: { spanName, binding, expected },
                    suggest: [
                        {
                            messageId: "rename",
                            data: { expected },
                            fix: (fixer) => fixer.replaceText(name, JSON.stringify(expected)),
                        },
                    ],
                })
            },
        }
    },
})
