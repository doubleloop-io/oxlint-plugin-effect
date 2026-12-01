import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import { test } from "node:test"

const repositoryRoot = new URL("../../", import.meta.url)

const rulesWithEvals = async () => {
    const files = await readdir(new URL("evals/", repositoryRoot))
    return files.flatMap((file) => /^(?<rule>.+)\.md$/u.exec(file)?.groups?.rule ?? []).sort()
}

// The rules linked from the "Tested on coding agents" section of the guide index.
const listedRules = async () => {
    const index = await readFile(new URL("docs/user-guide/README.md", repositoryRoot), "utf8")
    const section = /^## Tested on coding agents\n(?<body>[\s\S]*?)(?=^## |(?![\s\S]))/mu.exec(
        index,
    )?.groups?.body
    assert.ok(section !== undefined, 'docs/user-guide/README.md has no "Tested on coding agents"')
    return [...section.matchAll(/\]\(rules\/(?<rule>[^)]+)\.md\)/gu)]
        .map((match) => match.groups?.rule ?? "")
        .sort()
}

test('"Tested on coding agents" in the guide index lists exactly the rules with an eval file', async () => {
    assert.deepEqual(await listedRules(), await rulesWithEvals())
})
