import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { parseRuleCases, selectCase } from "./cases.ts"

const ts = (code: string) => ["```ts", code, "```"].join("\n")

const caseSection = (name: string, body: readonly string[]) =>
    [`## ${name}`, "", ...body].join("\n")

const validCase = (name: string) =>
    caseSection(name, [
        ts(`const ${name.replaceAll("-", "_")} = 1`),
        "",
        "Good: a good fix.",
        "Bad: a bad fix.",
    ])

const parse = (markdown: string) => parseRuleCases("some-rule", markdown, "evals/some-rule.md")

describe("parseRuleCases", () => {
    test("a case's ts block, Good: and Bad: become its code and rubric", () => {
        const markdown = [
            "# some-rule",
            "",
            caseSection("first-case", [
                "Some notes about the case.",
                "",
                ts("const a = 1\nconst b = 2"),
                "",
                "Good: the named function.",
                "Bad:   a `let` assigned in an `if`.  ",
            ]),
        ].join("\n")

        assert.deepEqual(parse(markdown), {
            rule: "some-rule",
            preamble: "",
            cases: [
                {
                    name: "first-case",
                    code: "const a = 1\nconst b = 2",
                    good: "the named function.",
                    bad: "a `let` assigned in an `if`.",
                },
            ],
        })
    })

    test("the cases keep the order of the file", () => {
        const markdown = [validCase("first-case"), validCase("second-case")].join("\n\n")

        assert.deepEqual(
            parse(markdown).cases.map(({ name }) => name),
            ["first-case", "second-case"],
        )
    })

    test("the ## preamble section becomes the preamble, not a case", () => {
        const markdown = [
            caseSection("preamble", [ts('import { Effect } from "effect"')]),
            validCase("a-case"),
        ].join("\n\n")

        const parsed = parse(markdown)

        assert.equal(parsed.preamble, 'import { Effect } from "effect"')
        assert.deepEqual(
            parsed.cases.map(({ name }) => name),
            ["a-case"],
        )
    })

    test("without a ## preamble section the preamble is empty", () => {
        assert.equal(parse(validCase("a-case")).preamble, "")
    })

    test("a ## heading inside a code fence does not start a section", () => {
        const markdown = caseSection("a-case", [
            ts("## not-a-case\nconst a = 1"),
            "",
            "Good: a good fix.",
            "Bad: a bad fix.",
        ])

        const parsed = parse(markdown)

        assert.deepEqual(
            parsed.cases.map(({ name }) => name),
            ["a-case"],
        )
        assert.equal(parsed.cases[0]?.code, "## not-a-case\nconst a = 1")
    })

    test("a Good: or Bad: line inside a code fence is not the rubric", () => {
        const markdown = caseSection("a-case", [
            ts("Good: inside the fence\nBad: inside the fence"),
            "",
            "Good: outside the fence.",
            "Bad: outside the fence.",
        ])

        const [parsed] = parse(markdown).cases

        assert.equal(parsed?.good, "outside the fence.")
        assert.equal(parsed?.bad, "outside the fence.")
    })

    test("a Good: and a Bad: only inside a code fence count as missing", () => {
        const markdown = caseSection("a-case", [
            ts("Good: inside the fence\nBad: inside the fence"),
        ])

        assert.throws(
            () => parse(markdown),
            /evals\/some-rule\.md:1: case "a-case" needs a `Good:` and a `Bad:` line/,
        )
    })

    test("a case without a Good: line throws", () => {
        const markdown = caseSection("a-case", [ts("const a = 1"), "", "Bad: a bad fix."])

        assert.throws(() => parse(markdown), /case "a-case" needs a `Good:` and a `Bad:` line/)
    })

    test("a case without a Bad: line throws", () => {
        const markdown = caseSection("a-case", [ts("const a = 1"), "", "Good: a good fix."])

        assert.throws(() => parse(markdown), /case "a-case" needs a `Good:` and a `Bad:` line/)
    })

    test("an empty Good: line counts as missing", () => {
        const markdown = caseSection("a-case", [
            ts("const a = 1"),
            "",
            "Good:   ",
            "Bad: a bad fix.",
        ])

        assert.throws(() => parse(markdown), /case "a-case" needs a `Good:` and a `Bad:` line/)
    })

    test("a case without a ts block throws", () => {
        const markdown = caseSection("a-case", ["Good: a good fix.", "Bad: a bad fix."])

        assert.throws(() => parse(markdown), /section "a-case" needs exactly one `ts` code block/)
    })

    test("a case with two ts blocks throws", () => {
        const markdown = caseSection("a-case", [
            ts("const a = 1"),
            "",
            ts("const b = 2"),
            "",
            "Good: a good fix.",
            "Bad: a bad fix.",
        ])

        assert.throws(() => parse(markdown), /section "a-case" needs exactly one `ts` code block/)
    })

    test("a case whose block has another language throws", () => {
        const markdown = caseSection("a-case", [
            "```js",
            "const a = 1",
            "```",
            "",
            "Good: a good fix.",
            "Bad: a bad fix.",
        ])

        assert.throws(() => parse(markdown), /section "a-case" needs exactly one `ts` code block/)
    })

    test("a case whose block has no language throws", () => {
        const markdown = caseSection("a-case", [
            "```",
            "const a = 1",
            "```",
            "",
            "Good: a good fix.",
            "Bad: a bad fix.",
        ])

        assert.throws(() => parse(markdown), /section "a-case" needs exactly one `ts` code block/)
    })

    test("a preamble without exactly one ts block throws", () => {
        const markdown = [caseSection("preamble", ["no code here"]), validCase("a-case")].join(
            "\n\n",
        )

        assert.throws(() => parse(markdown), /section "preamble" needs exactly one `ts` code block/)
    })

    test("a case name that is not kebab-case throws", () => {
        for (const name of ["A Case", "a_case", "aCase", "a--case", "-a-case", "a-case-"]) {
            assert.throws(
                () => parse(validCase("a-case").replace("## a-case", `## ${name}`)),
                /is not kebab-case/,
                name,
            )
        }
    })

    test("a case that appears twice throws, pointing at the second", () => {
        const markdown = [validCase("a-case"), validCase("a-case")].join("\n\n")

        assert.throws(() => parse(markdown), /evals\/some-rule\.md:10: case "a-case" appears twice/)
    })

    test("a file without cases throws", () => {
        assert.throws(
            () => parse("# some-rule\n\nJust an introduction.\n"),
            /evals\/some-rule\.md: no case/,
        )
    })

    test("a file with only a preamble throws", () => {
        assert.throws(
            () => parse(caseSection("preamble", [ts("const a = 1")])),
            /evals\/some-rule\.md: no case/,
        )
    })

    test("a Good: written over two lines throws instead of keeping the first line", () => {
        const markdown = caseSection("a-case", [
            ts("const a = 1"),
            "",
            "Good: a named function wrapping the effect,",
            "preferably at module level.",
            "Bad: a bad fix.",
        ])

        assert.throws(
            () => parse(markdown),
            /the `Good:` line continues on the next line; keep it on one line/,
        )
    })

    test("a Bad: written over two lines throws instead of keeping the first line", () => {
        const markdown = caseSection("a-case", [
            ts("const a = 1"),
            "",
            "Good: a good fix.",
            "Bad: a `let` assigned in an `if`,",
            "or the condition repeated.",
        ])

        assert.throws(
            () => parse(markdown),
            /the `Bad:` line continues on the next line; keep it on one line/,
        )
    })

    test("a case with two Good: lines throws instead of keeping the first", () => {
        const markdown = caseSection("a-case", [
            ts("const a = 1"),
            "",
            "Good: a good fix.",
            "Bad: a bad fix.",
            "",
            "Good: another good fix.",
        ])

        assert.throws(() => parse(markdown), /the case has 2 `Good:` lines; keep one/)
    })

    test("a case with two Bad: lines throws instead of keeping the first", () => {
        const markdown = caseSection("a-case", [
            ts("const a = 1"),
            "",
            "Bad: a bad fix.",
            "",
            "Good: a good fix.",
            "Bad: another bad fix.",
        ])

        assert.throws(() => parse(markdown), /the case has 2 `Bad:` lines; keep one/)
    })

    test("prose after a blank line or a code block is not a continuation of Good:", () => {
        const markdown = caseSection("a-case", [
            "Good: a good fix.",
            "Bad: a bad fix.",
            "",
            "A note after the rubric.",
            ts("const a = 1"),
            "Another note.",
        ])

        const [parsed] = parse(markdown).cases

        assert.equal(parsed?.good, "a good fix.")
        assert.equal(parsed?.bad, "a bad fix.")
    })
})

describe("selectCase", () => {
    const ruleCases = parse([validCase("first-case"), validCase("second-case")].join("\n\n"))

    test("without a name every case is kept", () => {
        assert.equal(selectCase(ruleCases, undefined), ruleCases)
    })

    test("a name keeps only that case", () => {
        const selected = selectCase(ruleCases, "second-case")

        assert.equal(selected.rule, "some-rule")
        assert.deepEqual(
            selected.cases.map(({ name }) => name),
            ["second-case"],
        )
    })

    test("an unknown name throws, listing the cases", () => {
        assert.throws(
            () => selectCase(ruleCases, "third-case"),
            /rule some-rule has no case "third-case" \(cases: first-case, second-case\)/,
        )
    })
})
