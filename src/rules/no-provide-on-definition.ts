import { defineRule, type ESTree, type SourceCode, type Variable } from "@oxlint/plugins"

import { calleeOf, isEffectFnApplication } from "../shared/effect-ast.ts"
import { runnerName } from "../shared/effect-runners.ts"
import { isTestFile } from "../shared/test-files.ts"

const pipeReceiver = (call: ESTree.CallExpression) => {
    const { callee } = call
    return callee.type === "MemberExpression" &&
        !callee.computed &&
        callee.property.type === "Identifier" &&
        callee.property.name === "pipe"
        ? callee.object
        : undefined
}

const isProgramDefinition = (node: ESTree.Node | undefined): boolean => {
    if (node?.type !== "CallExpression") return false
    if (calleeOf(node, "Effect") === "gen" || isEffectFnApplication(node)) return true
    return isProgramDefinition(pipeReceiver(node))
}

const isWithin = (inner: ESTree.Node, outer: ESTree.Node) =>
    inner.start >= outer.start && inner.end <= outer.end

// A value no caller further up could have chosen, because it exists only while the program runs:
// a parameter, a value obtained with `yield*`, or a local variable built from one of them.
// A local alias of a module-level Layer (`const layer = AppLive`) is not one.
const isRuntimeValue = (
    node: ESTree.Node,
    sourceCode: SourceCode,
    visited = new Set<Variable>(),
): boolean => {
    if (node.type === "YieldExpression" && node.delegate) return true
    return sourceCode.getScope(node).references.some((reference) => {
        const variable = reference.resolved
        if (variable === null || visited.has(variable) || !isWithin(reference.identifier, node)) {
            return false
        }
        visited.add(variable)
        const definition = variable.defs[0]
        if (definition?.type === "Parameter") return true
        const declarator = definition?.node
        return (
            definition?.type === "Variable" &&
            declarator?.type === "VariableDeclarator" &&
            declarator.init !== null &&
            isRuntimeValue(declarator.init, sourceCode, visited)
        )
    })
}

const providedValue = (provide: ESTree.CallExpression) =>
    provide.arguments[provide.arguments.length > 1 ? 1 : 0]

const providedDefinition = (provide: ESTree.CallExpression) => {
    if (provide.arguments.length > 1) return isProgramDefinition(provide.arguments[0])
    const parent = provide.parent
    if (parent?.type !== "CallExpression") return false
    // `Effect.fn("name")(body, Effect.provide(layer))`: the pipeable slot belongs to the definition.
    if (isEffectFnApplication(parent) && parent.arguments.indexOf(provide) > 0) return true
    return parent.arguments.includes(provide) && isProgramDefinition(pipeReceiver(parent))
}

const isRunnerCall = (node: ESTree.Node | null): node is ESTree.CallExpression =>
    node?.type === "CallExpression" &&
    node.callee.type === "MemberExpression" &&
    runnerName(node.callee) !== undefined

// The expression a `.pipe(…)` or a data-first `Effect.*` combinator builds around `node`.
const enclosingProgram = (node: ESTree.Node) => {
    const { parent } = node
    if (parent?.type === "MemberExpression" && parent.object === node) {
        const call = parent.parent
        return call?.type === "CallExpression" && pipeReceiver(call) === node ? call : undefined
    }
    return parent?.type === "CallExpression" &&
        parent.arguments.some((argument) => argument === node) &&
        (pipeReceiver(parent) !== undefined || calleeOf(parent, "Effect") !== undefined) &&
        !isRunnerCall(parent)
        ? parent
        : undefined
}

// `program.pipe(…, Effect.runPromise)`: the last step runs the program.
const endsWithRunner = (call: ESTree.CallExpression) => {
    const last = call.arguments.at(-1)
    return (
        pipeReceiver(call) !== undefined &&
        last?.type === "MemberExpression" &&
        runnerName(last) !== undefined
    )
}

// A program handed straight to `Effect.run*` has no caller to wire it: it is being dispatched.
const isDispatchedInline = (provide: ESTree.CallExpression) => {
    let program: ESTree.Node = provide
    for (let outer = enclosingProgram(program); outer; outer = enclosingProgram(program)) {
        if (endsWithRunner(outer)) return true
        program = outer
    }
    const { parent } = program
    return isRunnerCall(parent) && parent.arguments.some((argument) => argument === program)
}

// A program that provides its own layers can no longer be wired differently by its caller:
// the dispatch that picks the adapters is where `Effect.provide` belongs.
export const noProvideOnDefinitionRule = defineRule({
    meta: {
        type: "suggestion",
        docs: {
            description:
                "Keep `Effect.provide` off `Effect.gen`/`Effect.fn` definitions; provide where the program is dispatched. Test files are skipped.",
        },
        messages: {
            provideOnDefinition:
                "Define the program without layers and apply `Effect.provide` where it is dispatched, to a named program.",
        },
        schema: [],
    },
    createOnce(context) {
        let inTestFile = false

        return {
            // `it.effect(…, () => Effect.gen(…).pipe(Effect.provide(fakes)))` is the idiomatic test.
            before() {
                inTestFile = isTestFile(context)
            },
            CallExpression(node) {
                if (inTestFile || calleeOf(node, "Effect") !== "provide") return
                // A Layer built from a CLI option, or a context a Layer captures and hands back to
                // its methods: no caller further up could choose it, so this is where it belongs.
                const value = providedValue(node)
                if (
                    providedDefinition(node) &&
                    !(value !== undefined && isRuntimeValue(value, context.sourceCode)) &&
                    !isDispatchedInline(node)
                ) {
                    context.report({ node, messageId: "provideOnDefinition" })
                }
            },
        }
    },
})
