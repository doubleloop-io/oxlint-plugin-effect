import { RuleTester } from "oxlint/plugins-dev"

import { noSchemaAnyRule } from "./no-schema-any.ts"

new RuleTester().run("no-schema-any", noSchemaAnyRule, {
    valid: [
        "const Event = Schema.Struct({ payload: Schema.Unknown })",
        "const Event = Schema.Struct({ payload: Schema.Array(Schema.Unknown) })",
        // Another object's `Any`.
        "const kind = Kind.Any",
    ],
    invalid: [
        {
            code: "const Event = Schema.Struct({ payload: Schema.Any })",
            errors: [
                {
                    messageId: "schemaAny",
                    suggestions: [
                        {
                            messageId: "useUnknown",
                            output: "const Event = Schema.Struct({ payload: Schema.Unknown })",
                        },
                    ],
                },
            ],
        },
        {
            code: "const Batch = Schema.Array(Schema.Any)",
            errors: [
                {
                    messageId: "schemaAny",
                    suggestions: [
                        {
                            messageId: "useUnknown",
                            output: "const Batch = Schema.Array(Schema.Unknown)",
                        },
                    ],
                },
            ],
        },
    ],
})
