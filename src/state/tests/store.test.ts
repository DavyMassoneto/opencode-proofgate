import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { createStore } from "#proofgate/state"

function project(): string {
  const directory = mkdtempSync(join(tmpdir(), "proofgate-"))
  writeFileSync(join(directory, "present.ts"), "export const x = 1\n")
  return directory
}

describe("createStore", () => {
  it("creates one state per session and clears its targets", () => {
    const store = createStore()
    const state = store.get("s1")
    state.targets.add("src/a.ts")
    expect(store.get("s1").targets.size).toBe(1)
    store.clear("s1")
    expect(store.get("s1").targets.size).toBe(0)
  })

  it("prunes deleted files and keeps shell labels", () => {
    const directory = project()
    const store = createStore()
    const state = store.get("s1")
    state.targets.add("present.ts")
    state.targets.add("deleted.ts")
    state.targets.add("shell:npm install zod")
    store.pruneDeleted(state, directory)
    expect([...state.targets]).toEqual(["present.ts", "shell:npm install zod"])
  })
})
