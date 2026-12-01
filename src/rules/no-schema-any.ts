import { defineRule } from "@oxlint/plugins"

import { memberOf } from "../shared/effect-ast.ts"

export const noSchemaAnyRule = defineRule({
    meta: {
        type: "suggestion",
        docs: {
            description:
                "Declare a value of unknown shape with `Schema.Unknown`, not `Schema.Any`.",
        },
        hasSuggestions: true,
        messages: {
            schemaAny:
                "`Schema.Any` accepts anything and types it `any`, which turns off type checking wherever the value goes: use `Schema.Unknown` and narrow the value where it is used.",
            useUnknown: "Replace with `Schema.Unknown`.",
        },
        schema: [],
    },
    createOnce(context) {
        return {
            MemberExpression(node) {
                if (memberOf(node, "Schema") !== "Any") return
                context.report({
                    node,
                    messageId: "schemaAny",
                    suggest: [
                        {
                            messageId: "useUnknown",
                            fix: (fixer) => fixer.replaceText(node, "Schema.Unknown"),
                        },
                    ],
                })
            },
        }
    },
})
