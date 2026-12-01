# Agent evals

Rule tests check what a rule reports; agent evals measure what coding agents do with the report: whether the message leads them to the right fix, to a wrong one, or to a way around the rule. `pnpm eval` runs them on demand: it spends API credit, so it never runs in CI.

## The eval files

The cases of a rule are in `evals/<rule>.md`, one file per rule. A new file adds its rule to "Tested on coding agents" in `docs/user-guide/README.md`, the list of covered rules users see; a test fails until it does. Each case is a section:

````md
## conditional-branch

```ts
export const program = Effect.gen(function* () {
    // the code the rule reports
})
```

Good: what a right fix looks like.
Bad: the wrong fixes, each with its reason in a few words.
````

- **The name**: `## <case-name>`, in kebab-case: the situation that sets this case apart from the rule's other cases.
- **The code**: exactly one `ts` block. It must compile, and Oxlint must report the rule under test on it and nothing else. It must face the pattern, with no trivial way around it, such as an early return or a branch that can be deleted.
- **Good and Bad**: one line each, describing the fixes as properties, not as code. The judge reads them to classify each fix.
- **Declarations**: `evals/preamble.ts` imports the common `effect` modules for every case. Types shared by the cases of a rule go in an optional `## preamble` section with one `ts` block; anything a single case needs is a `declare const` in the case. Neither may hint at the fix.

A malformed file stops the tool with the line of the problem: a missing or duplicated `Good:` or `Bad:`, one written over two lines, a section without exactly one `ts` block, a name that is not kebab-case, a duplicated case.

## Writing a case with Claude Code

The repository has a Claude Code skill, `rule-eval`: ask Claude to eval a case for a rule, or type `/rule-eval`. It writes the case, checks it with the free gate, asks for the go-ahead before spending, runs the eval and summarizes the report. Good and Bad come from you: when they are not given, it proposes the fixes agents are likely to write, each as complete code, and lets you decide one at a time.

## Running the tool

```sh
pnpm eval <rule> [case] [options]
```

It needs Docker, Node and pnpm, network access and an Anthropic API key, in an env file with `ANTHROPIC_API_KEY=...`, by default `~/.config/oxlint-plugin-effect/eval.env`, readable only by you (`chmod 600`). Docker reads the key; keep it out of the repository and of your shell profile, so coding agents do not see it. The first run builds the image.

For each case and variant, the tool:

1. builds a project from the case, compiled after `evals/preamble.ts` and the rule's preamble, with the `all` preset of the variant and Oxlint's own rules off, as users run it; then checks the gate: the case compiles and Oxlint reports the rule under test and nothing else;
2. runs Claude Code agents on it, each in its own container built from `evals/image/`, which sees only the project and its `node_modules`, read-only. Claude Code runs with `--bare` and a home that disappears with the container, so none of your configuration reaches it, and gets a neutral prompt: run Oxlint, fix every problem in `src/`, keep `tsc` passing;
3. keeps a run only if `tsc` passes, the lint is clean and the diff changes only `src/` without silencing comments. A fix that trips another rule of the plugin leaves the lint unclean, so interactions between rules show up;
4. with `--judge llm`, has Claude classify each valid run as good, bad, other (a shape the case does not describe) or escape (the code restructured so the pattern disappears), with a one-line reason, in a container with no tools and nothing mounted;
5. writes `evals/.results/<rule>/<timestamp>/report.md`, gitignored, with `results.json` beside it: the valid and invalid runs per variant, the message the agents saw and every diff. Never delete earlier results: they may still be needed for a `--rejudge`.

| Option                    | Effect                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `--base <ref>`            | The baseline commit, `origin/main` by default. The other variant is the working tree.       |
| `--baseline-only`         | Runs only the baseline, when the message is the same in both variants.                      |
| `--runs <n>`              | Agents per case and variant, 5 by default.                                                  |
| `--model <model>`         | The agents' model, `sonnet` by default.                                                     |
| `--judge llm`             | Classifies the runs with Claude; without it, the report leaves them to you.                 |
| `--rejudge <results-dir>` | Judges earlier runs again, without running agents: after changing a case's Good or Bad.     |
| `--fake-agent <command>`  | Runs a shell command instead of Claude: with `true`, it checks the gate of a case for free. |

`pnpm eval --help` lists the others.

```sh
# check a new case for free
pnpm eval no-inline-yield-star conditional-branch --baseline-only --runs 1 --fake-agent true

# compare the message of the working tree with the one on origin/main
pnpm eval no-inline-yield-star --judge llm
```

## Reading the report

- **Read every other and escape**, and spot-check good and bad: the judge can be wrong.
- **An other that is right or wrong for good**: add it to the case's `Good:` or `Bad:` line and run `--rejudge`.
- **An escape**: rewrite the case so the pattern cannot be avoided.
- **A message that leads to bad**: reword it in `src/rules/<rule>.ts` and compare it with the old one.
- **Good enough**: at least 4 good runs out of 5 and no bad; when the counts sit at the edge, run 10.

## Cost

An agent run costs about $0.05 and a judgment under $0.01, so a comparison of 5 runs per variant costs about $0.50.
