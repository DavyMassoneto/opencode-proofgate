import { Option, Schema } from "effect"
import { type ScoredAnswer } from "#proofgate/integration"
import { ANSWER_COUNT_MESSAGE, ANSWER_NAME_MESSAGE, INVALID_PROBABILITY_MESSAGE } from "./constants"
import { VERIFICATION_PROBABILITY } from "./schemas"

function assertProbability(name: string, probability: number): void {
  const decoded = Schema.decodeUnknownOption(VERIFICATION_PROBABILITY)(probability)
  if (Option.isNone(decoded)) {
    throw new Error(`${INVALID_PROBABILITY_MESSAGE} ${name}`)
  }
}

export function validateVerificationAnswers(
  answers: ReadonlyArray<ScoredAnswer>,
  requiredNames: ReadonlyArray<string>,
): void {
  for (const answer of answers) {
    assertProbability(answer.name, answer.probability)
  }
  if (answers.length !== requiredNames.length) {
    throw new Error(ANSWER_COUNT_MESSAGE)
  }
  for (const name of requiredNames) {
    const matches = answers.filter((answer) => answer.name === name)
    if (matches.length !== 1) {
      throw new Error(`${ANSWER_NAME_MESSAGE} ${name}`)
    }
  }
}
