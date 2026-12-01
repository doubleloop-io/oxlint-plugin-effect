import type { ESTree, SourceCode } from "@oxlint/plugins"

export type FunctionNode = ESTree.Function | ESTree.ArrowFunctionExpression

export const isFunctionNode = (node: ESTree.Node | null | undefined): node is FunctionNode =>
    node?.type === "ArrowFunctionExpression" ||
    node?.type === "FunctionExpression" ||
    node?.type === "FunctionDeclaration"

// Like the anti-slop rules, names are matched literally: `import { Effect as E }` escapes.
export const memberOf = (
    node: ESTree.Node | null | undefined,
    object: string,
): string | undefined => {
    if (
        node?.type !== "MemberExpression" ||
        node.computed ||
        node.object.type !== "Identifier" ||
        node.object.name !== object ||
        node.property.type !== "Identifier"
    ) {
        return undefined
    }
    return node.property.name
}

export const calleeOf = (node: ESTree.Node | null | undefined, object: string) =>
    node?.type === "CallExpression" ? memberOf(node.callee, object) : undefined

// Both `Effect.fn("name")(body, ...pipeables)` and the unnamed `Effect.fn(body, ...pipeables)`.
export const isEffectFnApplication = (
    node: ESTree.Node | null | undefined,
): node is ESTree.CallExpression => {
    if (node?.type !== "CallExpression") return false
    const factory = memberOf(node.callee, "Effect")
    return factory === "fn" || factory === "fnUntraced" || calleeOf(node.callee, "Effect") === "fn"
}

export const isEffectGenerator = (fn: FunctionNode) => {
    const call = fn.parent
    if (!fn.generator || call?.type !== "CallExpression") return false
    if (calleeOf(call, "Effect") === "gen") return call.arguments.some((arg) => arg === fn)
    return isEffectFnApplication(call) && call.arguments[0] === fn
}

const isEffectCombinatorCallback = (fn: FunctionNode) =>
    fn.parent?.type === "CallExpression" &&
    memberOf(fn.parent.callee, "Effect") !== undefined &&
    fn.parent.arguments.some((arg) => arg === fn)

// Callbacks handed to an `Effect.*` combinator inside the generator still belong to its success
// path; the pipeable arguments of an `Effect.fn` nested in it are the handler slot, so they do
// not, and neither does a function the generator only defines (an HTTP handler, a service method).
export const isInsideEffectGeneratorBody = (node: ESTree.Node) => {
    let child: ESTree.Node = node
    for (let current: ESTree.Node | null = node.parent; current; current = current.parent) {
        if (
            isEffectFnApplication(current) &&
            current.arguments.findIndex((arg) => arg === child) > 0
        ) {
            return false
        }
        if (isFunctionNode(current)) {
            if (current.generator) return isEffectGenerator(current)
            if (!isEffectCombinatorCallback(current)) return false
        }
        child = current
    }
    return false
}

export const nearestFunction = (node: ESTree.Node): FunctionNode | undefined => {
    for (let current: ESTree.Node | null = node.parent; current; current = current.parent) {
        if (isFunctionNode(current)) return current
    }
    return undefined
}

// An async function that renders JSX is a React Server Component: it hands its outcome to React,
// and how failures become UI is the application's call, not a rule's.
export const isServerComponent = (fn: FunctionNode, rendersJsx: boolean) => fn.async && rendersJsx

export const isInlineFunction = (
    node: ESTree.Node | null | undefined,
): node is ESTree.ArrowFunctionExpression | ESTree.Function =>
    node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression"

// A function that never sees what it is called with: no parameter, or a single identifier
// parameter that is never read (`(_error) => …`). A destructured parameter counts as read.
export const ignoresItsArgument = (fn: FunctionNode, sourceCode: SourceCode) => {
    if (fn.params.length === 0) return true
    const [parameter] = fn.params
    if (fn.params.length > 1 || parameter?.type !== "Identifier") return false
    return sourceCode
        .getDeclaredVariables(fn)
        .every((variable) => variable.name !== parameter.name || variable.references.length === 0)
}

// The value a function returns when its body is that value alone: `() => x` or `() => { return x }`.
export const returnedExpression = (fn: FunctionNode): ESTree.Expression | undefined => {
    const { body } = fn
    if (body === null || body === undefined) return undefined
    if (body.type !== "BlockStatement") return body
    const [statement] = body.body
    return body.body.length === 1 && statement?.type === "ReturnStatement"
        ? (statement.argument ?? undefined)
        : undefined
}

// The value of a non-computed `key: value` property of an object literal, such as the `catch`
// of `Effect.tryPromise({ try, catch })`.
export const propertyValue = (
    node: ESTree.Node | null | undefined,
    key: string,
): ESTree.Node | undefined => {
    if (node?.type !== "ObjectExpression") return undefined
    for (const property of node.properties) {
        if (
            property.type === "Property" &&
            !property.computed &&
            ((property.key.type === "Identifier" && property.key.name === key) ||
                (property.key.type === "Literal" && property.key.value === key))
        ) {
            return property.value
        }
    }
    return undefined
}
