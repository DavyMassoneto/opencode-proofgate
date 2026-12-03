import { describe, expect, it } from "vitest"
import {
  analyzeTailMessages,
  excerptMiddle,
  extractEditedPaths,
  extractEditSummary,
  extractResultText,
} from "#proofgate/classify"

const GATE = "[Verification Gate]"

describe("excerptMiddle", () => {
  it("keeps short text intact", () => {
    expect(excerptMiddle("short", 10, 10)).toBe("short")
  })

  it("keeps both ends of long text", () => {
    const text = `HEAD${"x".repeat(5000)}TAIL`
    const excerpt = excerptMiddle(text, 4, 4)
    expect(excerpt.startsWith("HEAD")).toBe(true)
    expect(excerpt.endsWith("TAIL")).toBe(true)
    expect(excerpt).toContain("[truncated]")
  })
})

describe("extractEditedPaths", () => {
  it("reads edit and write targets", () => {
    expect(extractEditedPaths("edit", { path: "src/a.ts" })).toEqual(["src/a.ts"])
    expect(extractEditedPaths("write", { filePath: "src/b.ts" })).toEqual(["src/b.ts"])
  })

  it("reads every file header of a patch", () => {
    const patchText = "*** Begin Patch\n*** Update File: src/a.ts\n*** Add File: src/c.ts\n*** End Patch"
    expect(extractEditedPaths("patch", { patchText })).toEqual(["src/a.ts", "src/c.ts"])
  })

  it("returns nothing for an unrelated tool", () => {
    expect(extractEditedPaths("shell", {})).toEqual([])
  })
})

describe("extractEditSummary", () => {
  it("summarizes the edit payload", () => {
    expect(extractEditSummary("edit", { newString: "export const x = 1" })).toBe("export const x = 1")
  })
})

describe("extractResultText", () => {
  it("reads string content", () => {
    expect(extractResultText({ content: "ok" })).toBe("ok")
  })

  it("joins text parts", () => {
    expect(
      extractResultText({
        content: [
          { type: "text", text: "one" },
          { type: "text", text: "two" },
        ],
      }),
    ).toBe("one\ntwo")
  })

  it("reads string output", () => {
    expect(extractResultText({ output: "Tests 3 passed" })).toBe("Tests 3 passed")
  })

  it("returns an empty string for an empty result", () => {
    expect(extractResultText({})).toBe("")
  })
})

describe("analyzeTailMessages", () => {
  it("counts gate messages and reads the last assistant text", () => {
    const messages = [
      { type: "user", text: "do it" },
      { type: "assistant", agent: "build", content: [{ type: "text", text: "first" }] },
      { type: "synthetic", text: `${GATE} continue` },
      { type: "assistant", agent: "reviewer", content: [{ type: "text", text: "final" }] },
    ]
    const tail = analyzeTailMessages(messages, GATE)
    expect(tail.gateCount).toBe(1)
    expect(tail.lastAgent).toBe("reviewer")
    expect(tail.assistantText).toBe("final")
  })

  it("ignores text from earlier user turns", () => {
    const messages = [
      { type: "user", text: "old" },
      { type: "assistant", agent: "build", content: [{ type: "text", text: "ignored" }] },
      { type: "user", text: "new" },
      { type: "assistant", agent: "plan", content: [{ type: "text", text: "current" }] },
    ]
    const tail = analyzeTailMessages(messages, GATE)
    expect(tail.gateCount).toBe(0)
    expect(tail.assistantText).toBe("current")
  })
})
