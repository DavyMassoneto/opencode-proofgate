import { Option, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { extractResultEvidence, extractResultText, TOOL_RESULT } from "#proofgate/classify"

const EVIDENCE_TEXT = "Exercised C:\\workspace\\queue-debt.mjs | assert twice(21) === 42: PASS"

const LIVE_SHELL_RESULT = {
  output: { exitCode: 0, output: `${EVIDENCE_TEXT}\n` },
  content: [{ type: "text", text: `${EVIDENCE_TEXT}\n` }],
}

describe("extractResultText", () => {
  it("keeps canonical content beside structured shell output", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)(LIVE_SHELL_RESULT)
    expect(extractResultText(result)).toBe(EVIDENCE_TEXT)
  })

  it("reads structured output when it is the only text source", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)({
      output: { exitCode: 0, output: EVIDENCE_TEXT },
    })
    expect(extractResultText(result)).toBe(EVIDENCE_TEXT)
  })

  it("keeps content when execute output has another object shape", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)({
      output: { result: { value: 42 }, logs: ["ok"] },
      content: [{ type: "text", text: "42" }],
    })
    expect(extractResultText(result)).toBe("42")
  })

  it("keeps canonical content with arbitrary extra metadata", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)({
      output: { exitCode: 0, output: EVIDENCE_TEXT, trace: { span: "abc" } },
      content: [{ type: "text", text: EVIDENCE_TEXT, metadata: { line: 1 } }],
    })
    expect(extractResultText(result)).toBe(EVIDENCE_TEXT)
  })
})

describe("extractResultEvidence", () => {
  it("flags an explicit non-zero exit even when the text says PASS", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)({
      output: { exitCode: 1, output: EVIDENCE_TEXT },
      content: [{ type: "text", text: EVIDENCE_TEXT }],
    })
    const evidence = extractResultEvidence(result)
    expect(evidence.exitFailed).toBe(true)
    expect(evidence.text).toBe(EVIDENCE_TEXT)
  })

  it("does not fabricate evidence from structured output without text", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)({ output: { exitCode: 0 } })
    const evidence = extractResultEvidence(result)
    expect(evidence.text).toBe("")
    expect(evidence.exitFailed).toBe(false)
  })

  it("does not derive evidence from an unrelated structured output", () => {
    const result = Schema.decodeUnknownSync(TOOL_RESULT)({ output: { value: "PASS" } })
    expect(extractResultEvidence(result).text).toBe("")
  })

  it("rejects an invalid result shape instead of treating it as evidence", () => {
    const decoded = Schema.decodeUnknownOption(TOOL_RESULT)({ content: 42 })
    expect(Option.isNone(decoded)).toBe(true)
  })
})
