import { describe, expect, it } from "vitest"
import {
  ABOVE_RANGE_ANSWERS,
  BELOW_RANGE_ANSWERS,
  DUPLICATE_NAME_ANSWERS,
  MISSING_NAME_ANSWERS,
  NON_FINITE_ANSWERS,
  SHELL_ANSWER_NAMES,
  VALID_ANSWERS,
  validateVerificationAnswers,
} from "#proofgate/verify-shell"

describe("validateVerificationAnswers", () => {
  it("accepts one answer for every required shell predicate", () => {
    expect(() => validateVerificationAnswers(VALID_ANSWERS, SHELL_ANSWER_NAMES)).not.toThrow()
  })

  it("rejects a response missing a required predicate", () => {
    expect(() => validateVerificationAnswers(MISSING_NAME_ANSWERS, SHELL_ANSWER_NAMES)).toThrow()
  })

  it("rejects a duplicated predicate name", () => {
    expect(() => validateVerificationAnswers(DUPLICATE_NAME_ANSWERS, SHELL_ANSWER_NAMES)).toThrow()
  })

  it("rejects a probability above the 0..1 range", () => {
    expect(() => validateVerificationAnswers(ABOVE_RANGE_ANSWERS, SHELL_ANSWER_NAMES)).toThrow()
  })

  it("rejects a probability below the 0..1 range", () => {
    expect(() => validateVerificationAnswers(BELOW_RANGE_ANSWERS, SHELL_ANSWER_NAMES)).toThrow()
  })

  it("rejects a non-finite probability", () => {
    expect(() => validateVerificationAnswers(NON_FINITE_ANSWERS, SHELL_ANSWER_NAMES)).toThrow()
  })
})
