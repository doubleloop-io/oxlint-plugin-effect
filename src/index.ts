import { fileURLToPath } from "node:url"

import { eslintCompatPlugin } from "@oxlint/plugins"

import { adapterImportBoundaryRule } from "./rules/adapter-import-boundary.ts"
import { allErrorsHandledAtBoundaryRule } from "./rules/all-errors-handled-at-boundary.ts"
import { antiSlopNoManualEffectErrorTagRule } from "./rules/anti-slop-no-manual-effect-error-tag.ts"
import { antiSlopNoServiceConstructorImportsRule } from "./rules/anti-slop-no-service-constructor-imports.ts"
import { antiSlopPreferEffectMatchRule } from "./rules/anti-slop-prefer-effect-match.ts"
import { effectFnNameMatchesBindingRule } from "./rules/effect-fn-name-matches-binding.ts"
import { exportedSchemaIdentifierRule } from "./rules/exported-schema-identifier.ts"
import { noAsymmetricMatchHandlersRule } from "./rules/no-asymmetric-match-handlers.ts"
import { noEagerAcquireRule } from "./rules/no-eager-acquire.ts"
import { noEffectPromiseRule } from "./rules/no-effect-promise.ts"
import { noEffectReturnTypeRule } from "./rules/no-effect-return-type.ts"
import { noInlineSchemaCodecRule } from "./rules/no-inline-schema-codec.ts"
import { noInlineYieldStarRule } from "./rules/no-inline-yield-star.ts"
import { noManualDiscriminantComparisonRule } from "./rules/no-manual-discriminant-comparison.ts"
import { noManualDiscriminantConstructionRule } from "./rules/no-manual-discriminant-construction.ts"
import { noNestedMatchRule } from "./rules/no-nested-match.ts"
import { noParameterlessCatchAllRule } from "./rules/no-parameterless-catch-all.ts"
import { noProvideOnDefinitionRule } from "./rules/no-provide-on-definition.ts"
import { noSchemaAnyRule } from "./rules/no-schema-any.ts"
import { noThrowOrPrimitiveFailureRule } from "./rules/no-throw-or-primitive-failure.ts"
import { noTransportTypesInGeneratorRule } from "./rules/no-transport-types-in-generator.ts"
import { noUnboundedRetryRule } from "./rules/no-unbounded-retry.ts"
import { noYieldedMatchRule } from "./rules/no-yielded-match.ts"
import { preferEffectVitestRule } from "./rules/prefer-effect-vitest.ts"
import { preserveThrownCauseRule } from "./rules/preserve-thrown-cause.ts"
import { provideNamedLayerRule } from "./rules/provide-named-layer.ts"
import { redactedSecretNamesRule } from "./rules/redacted-secret-names.ts"
import { requireAbortSignalRule } from "./rules/require-abort-signal.ts"
import { runOnlyInRunnerRule } from "./rules/run-only-in-runner.ts"
import { serviceBuiltWithOfRule } from "./rules/service-built-with-of.ts"
import { servicePortShapeOnlyRule } from "./rules/service-port-shape-only.ts"
import { singleStylePerFunctionRule } from "./rules/single-style-per-function.ts"
import { splitSuccessPathFromErrorHandlingRule } from "./rules/split-success-path-from-error-handling.ts"
import { untracedRecursionRule } from "./rules/untraced-recursion.ts"

export { defaultEntryFiles } from "./shared/entry-files.ts"
export { defaultDiscriminants } from "./shared/tagged-values.ts"
export { defaultTestFiles } from "./shared/test-files.ts"

export const pluginName = "dl-effect"

// Resolved at runtime so it points at this file both from the sources and from `dist/`.
export const pluginPath = fileURLToPath(import.meta.url)

const dlEffectPlugin = eslintCompatPlugin({
    meta: { name: pluginName },
    rules: {
        "anti-slop-no-manual-effect-error-tag": antiSlopNoManualEffectErrorTagRule,
        "anti-slop-no-service-constructor-imports": antiSlopNoServiceConstructorImportsRule,
        "anti-slop-prefer-effect-match": antiSlopPreferEffectMatchRule,
        "adapter-import-boundary": adapterImportBoundaryRule,
        "all-errors-handled-at-boundary": allErrorsHandledAtBoundaryRule,
        "split-success-path-from-error-handling": splitSuccessPathFromErrorHandlingRule,
        "effect-fn-name-matches-binding": effectFnNameMatchesBindingRule,
        "exported-schema-identifier": exportedSchemaIdentifierRule,
        "no-asymmetric-match-handlers": noAsymmetricMatchHandlersRule,
        "no-throw-or-primitive-failure": noThrowOrPrimitiveFailureRule,
        "no-eager-acquire": noEagerAcquireRule,
        "no-effect-promise": noEffectPromiseRule,
        "no-effect-return-type": noEffectReturnTypeRule,
        "no-inline-schema-codec": noInlineSchemaCodecRule,
        "no-inline-yield-star": noInlineYieldStarRule,
        "no-manual-discriminant-comparison": noManualDiscriminantComparisonRule,
        "no-manual-discriminant-construction": noManualDiscriminantConstructionRule,
        "no-nested-match": noNestedMatchRule,
        "no-parameterless-catch-all": noParameterlessCatchAllRule,
        "no-provide-on-definition": noProvideOnDefinitionRule,
        "no-schema-any": noSchemaAnyRule,
        "no-transport-types-in-generator": noTransportTypesInGeneratorRule,
        "no-unbounded-retry": noUnboundedRetryRule,
        "no-yielded-match": noYieldedMatchRule,
        "prefer-effect-vitest": preferEffectVitestRule,
        "preserve-thrown-cause": preserveThrownCauseRule,
        "provide-named-layer": provideNamedLayerRule,
        "redacted-secret-names": redactedSecretNamesRule,
        "require-abort-signal": requireAbortSignalRule,
        "run-only-in-runner": runOnlyInRunnerRule,
        "service-built-with-of": serviceBuiltWithOfRule,
        "service-port-shape-only": servicePortShapeOnlyRule,
        "single-style-per-function": singleStylePerFunctionRule,
        "untraced-recursion": untracedRecursionRule,
    },
})

export default dlEffectPlugin
