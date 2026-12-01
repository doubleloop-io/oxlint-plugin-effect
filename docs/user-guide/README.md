---
title: "@doubleloop-io/oxlint-plugin-effect"
---

A set of [Oxlint](https://github.com/oxc-project/oxc) rules for [Effect](https://github.com/Effect-TS/effect/).

The rules are written and tested against Effect 4. Where an Effect 3 API has the same intent, the rules recognize its v3 name too: each rule's Trigger names them.

It complements the type-aware rules of [`@effect/tsgo`](alongside-effect-tsgo.md): it does not need them, and it checks what they do not.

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
- [Agent evals](agent-evals.md): how the messages are measured on coding agents, and on which rules.

## More from doubleloop

[effect-mongodb](https://doubleloop-io.github.io/effect-mongodb/): a [MongoDB](https://github.com/mongodb/node-mongodb-native) toolkit for Effect, by the same authors.
