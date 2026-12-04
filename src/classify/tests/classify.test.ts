import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import {
  analyzeTailMessages,
  excerptMiddle,
  extractEditedPaths,
  extractEditSummary,
  extractResultText,
  TAIL_MESSAGES,
} from "#proofgate/classify"
import { GATE_TAG } from "#proofgate/messages"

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
      { type: "synthetic", text: `${GATE_TAG} continue` },
      { type: "assistant", agent: "reviewer", content: [{ type: "text", text: "final" }] },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.gateCount).toBe(1)
    expect(tail.lastAgent).toBe("reviewer")
    expect(tail.assistantText).toBe("final")
  })

  it("ignores text from earlier user turns", () => {
    const messages = [
      { type: "user", id: "msg_user_old", text: "old" },
      { type: "assistant", id: "msg_assistant_old", agent: "build", content: [{ type: "text", text: "ignored" }] },
      { type: "user", id: "msg_user_new", text: "new" },
      { type: "assistant", id: "msg_assistant_new", agent: "plan", content: [{ type: "text", text: "current" }] },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.gateCount).toBe(0)
    expect(tail.userText).toBe("new")
    expect(tail.userMessageID).toBe("msg_user_new")
    expect(tail.assistantText).toBe("current")
    expect(tail.assistantMessageID).toBe("msg_assistant_new")
  })

  it("extracts the request and final response with ids from a schema fixture", () => {
    const messages = Schema.decodeUnknownSync(TAIL_MESSAGES)([
      { type: "synthetic", id: "msg_foreign", text: "[Other Gate] continue" },
      { type: "user", id: "msg_user", text: "Can you run the tests and report?" },
      {
        type: "assistant",
        id: "msg_assistant",
        agent: "reviewer",
        content: [{ type: "text", text: "Tests 10 passed; the request is complete." }],
      },
    ])
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.gateCount).toBe(0)
    expect(tail.userText).toBe("Can you run the tests and report?")
    expect(tail.userMessageID).toBe("msg_user")
    expect(tail.assistantText).toBe("Tests 10 passed; the request is complete.")
    expect(tail.assistantMessageID).toBe("msg_assistant")
    expect(tail.lastAgent).toBe("reviewer")
  })

  it("uses the final response instead of an earlier superseded comment", () => {
    const messages = [
      { type: "user", id: "msg_user", text: "Implement it" },
      {
        type: "assistant",
        id: "msg_comment",
        agent: "build",
        content: [{ type: "text", text: "I still need to run the tests." }],
      },
      {
        type: "assistant",
        id: "msg_final",
        agent: "build",
        content: [{ type: "text", text: "Implemented and validated; tests passed." }],
      },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.assistantText).toBe("Implemented and validated; tests passed.")
    expect(tail.assistantMessageID).toBe("msg_final")
  })

  it("counts only gate synthetics since the last real user turn", () => {
    const messages = [
      { type: "user", id: "msg_user_first", text: "first" },
      { type: "synthetic", id: "msg_gate_first", text: `${GATE_TAG} continue` },
      { type: "assistant", id: "msg_assistant_first", agent: "build", content: [{ type: "text", text: "first done" }] },
      { type: "user", id: "msg_user_second", text: "second" },
      { type: "synthetic", id: "msg_gate_second", text: `${GATE_TAG} continue` },
      {
        type: "assistant",
        id: "msg_assistant_second",
        agent: "build",
        content: [{ type: "text", text: "second done" }],
      },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.gateCount).toBe(1)
    expect(tail.userText).toBe("second")
    expect(tail.userMessageID).toBe("msg_user_second")
    expect(tail.assistantText).toBe("second done")
    expect(tail.assistantMessageID).toBe("msg_assistant_second")
  })

  it("does not invent message ids", () => {
    const messages = [
      { type: "user", text: "do it" },
      { type: "assistant", agent: "build", content: [{ type: "text", text: "done" }] },
    ]
    const tail = analyzeTailMessages(messages, GATE_TAG)
    expect(tail.userMessageID).toBeUndefined()
    expect(tail.assistantMessageID).toBeUndefined()
  })
})
