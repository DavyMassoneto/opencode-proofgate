import { describe, expect, it } from "vitest"
import {
  DENIED_DECISION,
  DIRECT_WRITE_COMMAND,
  ISSUE_COMMAND,
  makeSut,
  PIPELINE_WRITE_COMMAND,
  UNCHANGED_DECISION,
} from "./support"

describe("shell write regression", () => {
  it("allows the exact issue command", async () => {
    const { sut, input } = await makeSut(ISSUE_COMMAND)
    expect(sut(input)).toEqual(UNCHANGED_DECISION)
  })

  it("denies echo hacked > math.js", async () => {
    const { sut, input } = await makeSut(DIRECT_WRITE_COMMAND)
    expect(sut(input)).toEqual(DENIED_DECISION)
  })

  it("denies the issue command piped to tee math.js", async () => {
    const { sut, input } = await makeSut(PIPELINE_WRITE_COMMAND)
    expect(sut(input)).toEqual(DENIED_DECISION)
  })
})
