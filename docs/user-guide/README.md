---
title: "@doubleloop-io/oxlint-plugin-effect"
---

A set of [Oxlint](https://github.com/oxc-project/oxc) rules for [Effect](https://github.com/Effect-TS/effect/).

The rules are written and tested against Effect 4. Where an Effect 3 API has the same intent, the rules recognize its v3 name too: each rule's Trigger names them.

It complements the type-aware rules of [`@effect/tsgo`](alongside-effect-tsgo.md): it does not need them, and it checks what they do not.

## Tested on coding agents

Coding agents fix code from the warning alone, so a message steers the fix. The messages of these rules are covered by agent evals: Claude Code agents fix cases written for the rule, and the message must lead them to the right fix, not to a wrong one or a way around the rule: [`no-effect-promise`](rules/no-effect-promise.md), [`no-effect-return-type`](rules/no-effect-return-type.md), [`no-inline-yield-star`](rules/no-inline-yield-star.md), [`no-manual-discriminant-construction`](rules/no-manual-discriminant-construction.md), [`no-nested-match`](rules/no-nested-match.md), [`no-parameterless-catch-all`](rules/no-parameterless-catch-all.md), [`no-provide-on-definition`](rules/no-provide-on-definition.md), [`no-yielded-match`](rules/no-yielded-match.md), [`prefer-effect-fn`](rules/prefer-effect-fn.md), [`service-built-with-of`](rules/service-built-with-of.md), [`split-success-path-from-error-handling`](rules/split-success-path-from-error-handling.md).

How the evals work: [`docs/agent-evals.md`](https://github.com/doubleloop-io/oxlint-plugin-effect/blob/main/docs/agent-evals.md) in the repository.

## Guide

- [Installation](installation.md): the package and the Node and Oxlint versions it requires.
- [Configuration](configuration.md): the `all` preset and picking rules.
- [Shared settings](shared-settings.md): the settings that describe your project, their defaults and the rules that use them.
- [Alongside `@effect/tsgo`](alongside-effect-tsgo.md): combining its presets with this one.
- [Default configuration](default-configuration.md): `all` with every setting and option spelled out.
- [Versioning](versioning.md): what a release may change and which Oxlint versions are supported.
- [Troubleshooting](troubleshooting.md): the problems most often hit when adopting the plugin.

## Rules

- [Rules overview](rules.md): every rule, grouped by topic.
- [Common limits](common-limits.md): the limits every rule shares.

## More from doubleloop

[effect-mongodb](https://doubleloop-io.github.io/effect-mongodb/): a [MongoDB](https://github.com/mongodb/node-mongodb-native) toolkit for Effect, by the same authors.
