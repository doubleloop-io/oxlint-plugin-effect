---
title: Agent evals
order: 9
---

Coding agents read the warnings of this plugin and fix the code. A rule's tests check what it reports; agent evals measure what agents do with the report: whether the message leads them to the right fix, to a wrong one, or to a way around the rule.

## What a measurement is

- **A case**: a small TypeScript project with the pattern a rule reports, and a description of what a right fix (Good) and a wrong fix (Bad) look like. The cases of a rule are in [`evals/<rule>.md`](https://github.com/doubleloop-io/oxlint-plugin-effect/tree/main/evals) in the repository.
- **The runs**: Claude Code agents fix the case, each in its own container, with a neutral prompt: run Oxlint, fix every problem, keep `tsc` passing. The prompt names neither the rule nor the fix: what they know of it comes from the message. A run counts only if `tsc` passes and the lint is clean with the `all` preset, so a fix that trips another rule of the plugin does not count.
- **The verdict**: each fix is classified as good, bad, other (a shape the case does not describe) or escape (the code restructured so the pattern disappears without being fixed). An LLM judge proposes the category, a maintainer reads the diffs.
- **Good enough**: a message is kept when at least 4 runs out of 5 are good and none is bad.
- **Control cases**: some cases check that a message does not push agents too far, such as replacing a union of your own with Effect's `Result` because its tags look like `Result`'s.

## What it changed

When the agents fixed a case the wrong way, the message was reworded and measured again against the old one. These messages come out of such a measurement:

- [`no-inline-yield-star`](rules/no-inline-yield-star.md): its own hint for a `yield*` on the right of `&&`, `||` or `??`, keeping the operator in the expression rather than moving it into `Effect.flatMap`.
- [`no-effect-return-type`](rules/no-effect-return-type.md): `satisfies` for keeping a returned value checked against a named type.
- [`no-manual-discriminant-construction`](rules/no-manual-discriminant-construction.md): for a literal with the `_tag` of `Result`, `Either` or `Option`, the constructors of Effect's own type.
- [`no-parameterless-catch-all`](rules/no-parameterless-catch-all.md): decide per failure of the error type, catching by tag only the failures the fallback is meant for.

## Rules with cases

[`no-effect-promise`](rules/no-effect-promise.md), [`no-effect-return-type`](rules/no-effect-return-type.md), [`no-inline-yield-star`](rules/no-inline-yield-star.md), [`no-manual-discriminant-construction`](rules/no-manual-discriminant-construction.md), [`no-nested-match`](rules/no-nested-match.md), [`no-parameterless-catch-all`](rules/no-parameterless-catch-all.md), [`no-provide-on-definition`](rules/no-provide-on-definition.md), [`no-yielded-match`](rules/no-yielded-match.md), [`prefer-effect-fn`](rules/prefer-effect-fn.md), [`service-built-with-of`](rules/service-built-with-of.md), [`split-success-path-from-error-handling`](rules/split-success-path-from-error-handling.md).

## Limits

- **A sample, not a guarantee**: 5 runs per case, with one agent model, Claude Sonnet. Other agents and models may fix the same report differently.
- **Some rules only**: the rules without cases have messages that were never measured on agents.
- **The cases are small**: one file, with the declarations it needs. In a real codebase an agent also sees the code around the report, which may lead it elsewhere.

## Running them

The tool is `pnpm eval`, for maintainers: it spends API credit, so it runs on demand, never in CI. How to write a case and run it: [Agent evals](https://github.com/doubleloop-io/oxlint-plugin-effect/blob/main/CONTRIBUTING.md#agent-evals) in `CONTRIBUTING.md`.
