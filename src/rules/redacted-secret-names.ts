import { defineRule, type ESTree, type SourceCode } from "@oxlint/plugins"

import { calleeOf, memberOf } from "../shared/effect-ast.ts"
import { propertyName } from "../shared/tagged-values.ts"

// A naming heuristic: `_JSON` is here because a service account key travels as inline JSON, and
// connection strings carry the password. Not `_URI` alone: OAuth's `REDIRECT_URI` is public.
const secretName =
    /(KEY|SECRET|TOKEN|PASSWORD|CREDENTIALS?|_JSON|DATABASE_URL|_DSN|CONNECTION_STRING)$/

// `RSA_PUBLIC_KEY`, `NEXT_PUBLIC_MAPS_KEY`, `STRIPE_PUBLISHABLE_KEY`: meant to be seen.
const publicName = /(^|_)(PUBLIC|PUBLISHABLE)(_|$)/

const isDefaultSecretName = (name: string) => secretName.test(name) && !publicName.test(name)

// An entry of `secretConfigNames` matches the whole name or its end: `PAT` matches `GITLAB_PAT`.
const matchesSecretConfigName = (name: string, secretConfigNames: ReadonlyArray<string>) =>
    isDefaultSecretName(name) ||
    secretConfigNames.some((entry) => name === entry || name.endsWith(`_${entry}`))

// No generic `token`: `nextPageToken` and `tokenType` are not secrets.
const defaultSecretFields = [
    "password",
    "secret",
    "apiKey",
    "accessToken",
    "refreshToken",
    "idToken",
]

// `optionalWith` and `annotations` are the Effect 3 names.
const nullableWrappers = new Set([
    "optional",
    "optionalKey",
    "optionalWith",
    "NullOr",
    "UndefinedOr",
    "NullishOr",
])
const chainMethods = new Set(["pipe", "check", "annotate", "annotations"])

const isRedactedSchema = (node: ESTree.Node | undefined) =>
    node?.type === "CallExpression" &&
    (memberOf(node.callee, "Schema")?.startsWith("Redacted") ?? false)

// Effect 3 spells it `Config.redacted`, which also wraps a config: `Config.redacted(Config.string(…))`.
const isRedactedConfig = (node: ESTree.Node | null) => {
    const name = calleeOf(node, "Config")
    if (name === "Redacted" || name === "redacted") return true
    return (
        name === "schema" && node?.type === "CallExpression" && isRedactedSchema(node.arguments[0])
    )
}

const isRedactedReference = (node: ESTree.Node) =>
    (memberOf(node, "Schema") ?? calleeOf(node, "Schema"))?.startsWith("Redacted") ?? false

// `Schema.String`, `Schema.NonEmptyString.check(…)`, `Schema.optional(Schema.String)`: a schema
// that is visibly plain text. A named schema (`AccessToken`) may already be `Redacted`.
const isPlainSchema = (node: ESTree.Node | undefined): boolean => {
    if (node?.type === "MemberExpression") {
        const name = memberOf(node, "Schema")
        return name !== undefined && !name.startsWith("Redacted")
    }
    if (node?.type !== "CallExpression") return false
    const wrapper = calleeOf(node, "Schema")
    if (wrapper !== undefined)
        return nullableWrappers.has(wrapper) && isPlainSchema(node.arguments[0])
    const { callee } = node
    if (
        callee.type !== "MemberExpression" ||
        callee.computed ||
        callee.property.type !== "Identifier" ||
        !chainMethods.has(callee.property.name)
    ) {
        return false
    }
    return !node.arguments.some(isRedactedReference) && isPlainSchema(callee.object)
}

// `Schema.Struct({…})` and `Schema.Class<X>("X")({…})`.
const fieldsOf = (node: ESTree.CallExpression) => {
    const isStruct = calleeOf(node, "Schema") === "Struct"
    const isClass = calleeOf(node.callee, "Schema") === "Class"
    const fields = isStruct || isClass ? node.arguments[0] : undefined
    return fields?.type === "ObjectExpression" ? fields : undefined
}

// `password` matches `password` and `dbPassword`, not `passwordPolicy`.
const matchesSecretField = (name: string, secretFields: ReadonlyArray<string>) =>
    secretFields.some(
        (field) =>
            name === field || name.endsWith(`${field.charAt(0).toUpperCase()}${field.slice(1)}`),
    )

const configuredNames = (options: ReadonlyArray<unknown>, key: string) => {
    const [first] = options
    if (typeof first !== "object" || first === null || !(key in first)) return undefined
    const names: unknown = (first as Record<string, unknown>)[key]
    return Array.isArray(names)
        ? names.filter((name): name is string => typeof name === "string")
        : []
}

// The Config constructors a suggestion can rewrite without changing what is read: Effect 3 wraps
// the config itself, so `nonEmptyString` keeps its check; Effect 4's `Config.Redacted` takes only
// a name, so only `Config.String` has a redacted equivalent.
const redactedRewrite = (node: ESTree.CallExpression, sourceCode: SourceCode) => {
    const name = calleeOf(node, "Config")
    if (name === undefined || isRedactedConfig(node.parent)) return undefined
    if (name === "string" || name === "nonEmptyString") {
        return { version: "v3", text: `Config.redacted(${sourceCode.getText(node)})` }
    }
    const [argument] = node.arguments
    if (name === "String" && node.arguments.length === 1 && argument?.type === "Literal") {
        return { version: "v4", text: `Config.Redacted(${sourceCode.getText(argument)})` }
    }
    return undefined
}

export const redactedSecretNamesRule = defineRule({
    meta: {
        type: "suggestion",
        docs: {
            description:
                "Read configuration values and declare Schema fields whose name looks like a secret as `Redacted`.",
        },
        messages: {
            notRedacted:
                "`{{name}}` looks like a secret: read it with `Config.schema(Schema.Redacted(...), name)` or, v3: `Config.redacted(name)`, v4: `Config.Redacted(name)`.",
            fieldNotRedacted:
                "`{{name}}` looks like a secret: declare it as `Schema.Redacted(...)` so it stays out of logs.",
            readRedacted: "{{version}}: read it with `{{text}}`.",
        },
        hasSuggestions: true,
        schema: [
            {
                type: "object",
                properties: {
                    secretFields: { type: "array", items: { type: "string" }, uniqueItems: true },
                    secretConfigNames: {
                        type: "array",
                        items: { type: "string" },
                        uniqueItems: true,
                    },
                },
                additionalProperties: false,
            },
        ],
    },
    createOnce(context) {
        let secretFields: ReadonlyArray<string> = defaultSecretFields
        let secretConfigNames: ReadonlyArray<string> = []

        const checkConfig = (node: ESTree.CallExpression) => {
            if (calleeOf(node, "Config") === undefined) return
            if (isRedactedConfig(node) || isRedactedConfig(node.parent)) return
            for (const argument of node.arguments) {
                if (
                    argument.type === "Literal" &&
                    typeof argument.value === "string" &&
                    matchesSecretConfigName(argument.value, secretConfigNames)
                ) {
                    const rewrite = redactedRewrite(node, context.sourceCode)
                    context.report({
                        node: argument,
                        messageId: "notRedacted",
                        data: { name: argument.value },
                        suggest:
                            rewrite === undefined
                                ? []
                                : [
                                      {
                                          messageId: "readRedacted",
                                          data: rewrite,
                                          fix: (fixer) => fixer.replaceText(node, rewrite.text),
                                      },
                                  ],
                    })
                }
            }
        }

        const checkSchemaFields = (node: ESTree.CallExpression) => {
            for (const property of fieldsOf(node)?.properties ?? []) {
                if (property.type !== "Property") continue
                const name = propertyName(property)
                if (name === undefined || !matchesSecretField(name, secretFields)) continue
                if (!isPlainSchema(property.value)) continue
                context.report({
                    node: property.key,
                    messageId: "fieldNotRedacted",
                    data: { name },
                })
            }
        }

        return {
            before() {
                secretFields =
                    configuredNames(context.options, "secretFields") ?? defaultSecretFields
                secretConfigNames = configuredNames(context.options, "secretConfigNames") ?? []
            },
            CallExpression(node) {
                checkConfig(node)
                checkSchemaFields(node)
            },
        }
    },
})
