import { defineRule, type ESTree, type Scope, type SourceCode } from "@oxlint/plugins"

import { calleeOf, memberOf, propertyValue } from "../shared/effect-ast.ts"

// What a policy is known to do: stop at some point, never stop, or neither, when it comes from
// another module or an expression the rule cannot read. Only "unbounded" is reported.
type Bound = "bounded" | "unbounded" | "unknown"

// Effect 3 and Effect 4 names together: `recurUpTo` is Effect 3 only, `once` Effect 4 only.
const boundedConstructors = new Set(["recurs", "during", "recurUpTo", "once"])
const unboundedConstructors = new Set([
    "exponential",
    "spaced",
    "fixed",
    "fibonacci",
    "forever",
    "linear",
    "windowed",
    "identity",
    "recurWhile",
    "recurUntil",
])

const anyBounded = (bounds: ReadonlyArray<Bound>): Bound => {
    if (bounds.includes("bounded")) return "bounded"
    return bounds.includes("unknown") ? "unknown" : "unbounded"
}

const allBounded = (bounds: ReadonlyArray<Bound>): Bound => {
    if (bounds.includes("unbounded")) return "unbounded"
    return bounds.includes("unknown") ? "unknown" : "bounded"
}

// How a combinator changes the bound of the schedule it wraps, `incoming`, given the bounds of
// its other arguments. The same table serves the data-first form, `Schedule.jittered(schedule)`,
// and a pipe step, `schedule.pipe(Schedule.jittered)`.
type Combine = (incoming: Bound, others: ReadonlyArray<Bound>) => Bound

// Keep the bound of the schedule they wrap. `whileInput`/`untilInput` choose which inputs to
// retry, like the `while`/`until` options: they are not a bound. `whileOutput`/`untilOutput` are
// not here: a predicate on the delay or the count often stops the schedule, so the rule cannot
// tell.
const keep: Combine = (incoming) => incoming
// Stop as soon as one schedule stops: Effect 3 `intersect`, `compose`, Effect 4 `max`.
const stopsWhenAnyStops: Combine = (incoming, others) => anyBounded([incoming, ...others])
// Stop only when every schedule stops: Effect 3 `union`, its alias `either`, `andThen`,
// Effect 4 `min`, `concat`.
const stopsWhenAllStop: Combine = (incoming, others) => allBounded([incoming, ...others])
// Limit the schedule they wrap: `Schedule.upTo(schedule, duration)` or, in a pipe,
// `Schedule.upTo(duration)`. Without the limit, as `Schedule.upTo(duration)` outside a pipe,
// the call is not read.
const limits: Combine = (_incoming, others) => (others.length > 0 ? "bounded" : "unknown")

const entries = (names: ReadonlyArray<string>, combine: Combine) =>
    names.map((name): [string, Combine] => [name, combine])

const combinators = new Map<string, Combine>([
    ...entries(["upTo"], limits),
    ...entries(
        [
            "jittered",
            "modifyDelay",
            "addDelay",
            "delayed",
            "map",
            "as",
            "asVoid",
            "tap",
            "tapInput",
            "tapOutput",
            "passthrough",
            "mapInput",
            "whileInput",
            "untilInput",
            "resetAfter",
        ],
        keep,
    ),
    ...entries(["intersect", "compose", "max"], stopsWhenAnyStops),
    ...entries(["union", "either", "andThen", "min", "concat"], stopsWhenAllStop),
])

// `F.pipe(x, f, g)`, `pipe(x, f, g)` and `x.pipe(f, g)`, as the start and the steps.
const pipeOf = (node: ESTree.CallExpression) => {
    const { callee } = node
    const isPipeFunction =
        (callee.type === "Identifier" && callee.name === "pipe") ||
        (callee.type === "MemberExpression" &&
            !callee.computed &&
            callee.object.type === "Identifier" &&
            callee.property.type === "Identifier" &&
            callee.property.name === "pipe" &&
            (callee.object.name === "F" || callee.object.name === "Function"))
    if (isPipeFunction) {
        const [start, ...steps] = node.arguments
        return start === undefined ? undefined : { start, steps }
    }
    if (
        callee.type === "MemberExpression" &&
        !callee.computed &&
        callee.property.type === "Identifier" &&
        callee.property.name === "pipe"
    ) {
        return { start: callee.object, steps: node.arguments }
    }
    return undefined
}

// Effect 4 `min`/`max` take the schedules as an array: `Schedule.min([a, b])`.
const scheduleArguments = (node: ESTree.CallExpression): ReadonlyArray<ESTree.Node | null> => {
    const [only] = node.arguments
    return node.arguments.length === 1 && only?.type === "ArrayExpression"
        ? only.elements
        : node.arguments
}

const constantInit = (identifier: { readonly name: string }, scope: Scope | null) => {
    for (let current = scope; current; current = current.upper) {
        const definition = current.set.get(identifier.name)?.defs[0]
        if (definition === undefined) continue
        const declarator = definition.node
        if (
            declarator.type === "VariableDeclarator" &&
            declarator.parent?.type === "VariableDeclaration" &&
            declarator.parent.kind === "const"
        ) {
            return declarator.init ?? undefined
        }
        return undefined
    }
    return undefined
}

const makeBoundOf = (sourceCode: SourceCode) => {
    const visiting = new Set<ESTree.Node>()

    // A pipe step applied to what precedes it: `Schedule.upTo("1 minute")`, `Schedule.jittered`.
    const applyStep = (incoming: Bound, step: ESTree.Node): Bound => {
        const bare = memberOf(step, "Schedule")
        if (bare !== undefined) return combinators.get(bare)?.(incoming, []) ?? "unknown"
        const name = calleeOf(step, "Schedule")
        if (name === undefined || step.type !== "CallExpression") return "unknown"
        return combinators.get(name)?.(incoming, step.arguments.map(boundOf)) ?? "unknown"
    }

    const boundOf = (node: ESTree.Node): Bound => {
        if (visiting.has(node)) return "unknown"
        visiting.add(node)
        try {
            return evaluate(node)
        } finally {
            visiting.delete(node)
        }
    }

    const evaluate = (node: ESTree.Node): Bound => {
        if (node.type === "Identifier") {
            const init = constantInit(node, sourceCode.getScope(node))
            return init === undefined ? "unknown" : boundOf(init)
        }
        const bare = memberOf(node, "Schedule")
        if (bare !== undefined) {
            if (boundedConstructors.has(bare)) return "bounded"
            return unboundedConstructors.has(bare) ? "unbounded" : "unknown"
        }
        if (node.type !== "CallExpression") return "unknown"
        const pipe = pipeOf(node)
        if (pipe !== undefined) return pipe.steps.reduce(applyStep, boundOf(pipe.start))
        const name = calleeOf(node, "Schedule")
        if (name === undefined) return "unknown"
        if (boundedConstructors.has(name)) return "bounded"
        if (unboundedConstructors.has(name)) return "unbounded"
        const combine = combinators.get(name)
        // The data-first form of a combinator: `Schedule.jittered(schedule)`.
        const [first, ...rest] = scheduleArguments(node)
        if (combine === undefined || first === undefined) return "unknown"
        return combine(boundOfElement(first), rest.map(boundOfElement))
    }

    const boundOfElement = (node: ESTree.Node | null) => (node === null ? "unknown" : boundOf(node))

    return boundOf
}

// The options of `Effect.retry`: `times` bounds it; `while`/`until` alone retry for as long as
// the error matches; `schedule` is as bounded as the schedule.
const optionsBound = (options: ESTree.ObjectExpression, boundOf: (node: ESTree.Node) => Bound) => {
    if (options.properties.some((property) => property.type === "SpreadElement")) return "unknown"
    if (propertyValue(options, "times") !== undefined) return "bounded"
    const schedule = propertyValue(options, "schedule")
    if (schedule !== undefined) return boundOf(schedule)
    return propertyValue(options, "while") !== undefined ||
        propertyValue(options, "until") !== undefined
        ? "unbounded"
        : "unknown"
}

// The policy argument: last but one data-first (`Effect.retry(effect, policy)`), first in a pipe.
const policyOf = (node: ESTree.CallExpression, name: string) => {
    const pipeableArity = name === "retryOrElse" ? 2 : 1
    return node.arguments.length > pipeableArity ? node.arguments[1] : node.arguments[0]
}

export const noUnboundedRetryRule = defineRule({
    meta: {
        type: "problem",
        docs: {
            description: "Bound the policy of `Effect.retry` in attempts or in time.",
        },
        messages: {
            unbounded:
                "This `Effect.{{name}}` policy never stops, so a failure that does not go away is retried forever: bound it with `times`, `Schedule.recurs(n)`, `Schedule.upTo(…)` or `Schedule.during(…)`. `while`/`until` choose which errors to retry, not how many times.",
        },
        schema: [],
    },
    createOnce(context) {
        return {
            CallExpression(node) {
                const name = calleeOf(node, "Effect")
                if (name !== "retry" && name !== "retryOrElse") return
                const policy = policyOf(node, name)
                if (policy === undefined || policy.type === "SpreadElement") return
                const boundOf = makeBoundOf(context.sourceCode)
                const bound =
                    policy.type === "ObjectExpression"
                        ? optionsBound(policy, boundOf)
                        : boundOf(policy)
                if (bound === "unbounded") {
                    context.report({ node: policy, messageId: "unbounded", data: { name } })
                }
            },
        }
    },
})
