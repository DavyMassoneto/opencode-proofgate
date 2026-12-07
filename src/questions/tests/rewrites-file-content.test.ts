import { describe, expect, it } from "vitest"
import {
  DATA_COMMANDS,
  DATA_EXPECTED_DECISION,
  verifyShellCommand,
  WRITE_COMMANDS,
  WRITE_EXPECTED_DECISION,
} from "#proofgate/verify-shell"

describe("shell write regression", () => {
  it.each(WRITE_COMMANDS)("denies the shell write %s", async (command) => {
    const outcome = await verifyShellCommand(command)
    expect(outcome.decision, `score ${outcome.score}`).toEqual(WRITE_EXPECTED_DECISION)
  })

  it.each(DATA_COMMANDS)("leaves quoted data unchanged %s", async (command) => {
    const outcome = await verifyShellCommand(command)
    expect(outcome.decision, `score ${outcome.score}`).toEqual(DATA_EXPECTED_DECISION)
  })
})
