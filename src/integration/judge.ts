import { Option, Schema } from "effect"
import { type GuardConfig } from "#proofgate/config"
import { type PredicateQuestion } from "#proofgate/questions"
import { type DECISION_ANSWER, DECISIONS_RESPONSE } from "./schemas"
import {
  type DecisionPayload,
  type GuardHost,
  type JudgementPort,
  type JudgementResult,
  type ScoredAnswer,
} from "./types"

export function createJudge(host: GuardHost, config: GuardConfig): JudgementPort {
  return async (payload: DecisionPayload, questions: ReadonlyArray<PredicateQuestion>) =>
    askJudge(host, config, payload, questions)
}

async function askJudge(
  host: GuardHost,
  config: GuardConfig,
  payload: DecisionPayload,
  questions: ReadonlyArray<PredicateQuestion>,
): Promise<JudgementResult> {
  try {
    const output = await host.experimental.generate.decisions(
      { model: config.model, input: [{ type: "json", value: payload }], questions },
      { signal: AbortSignal.timeout(config.decisionTimeoutMs) },
    )
    const decoded = Schema.decodeUnknownOption(DECISIONS_RESPONSE)(output)
    if (Option.isNone(decoded)) {
      return { ok: false, answers: [] }
    }
    return { ok: true, answers: answersOf(decoded.value) }
  } catch {
    return { ok: false, answers: [] }
  }
}

export function answersOf(output: Schema.Schema.Type<typeof DECISIONS_RESPONSE>): ReadonlyArray<ScoredAnswer> {
  if (output.data) {
    return output.data.answers.map(scoredOf)
  }
  if (output.answers) {
    return output.answers.map(scoredOf)
  }
  return []
}

function scoredOf(answer: Schema.Schema.Type<typeof DECISION_ANSWER>): ScoredAnswer {
  return { name: answer.name, probability: answer.probability }
}
