import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Schema } from "effect"
import { expect } from "vitest"
import {
  DEFAULT_DECISION_TIMEOUT_MS,
  DEFAULT_THRESHOLDS,
  MAX_THRESHOLD,
  MIN_THRESHOLD,
  type ModelRef,
} from "#proofgate/config"
import { shellJudgementOf } from "#proofgate/integration"
import { resolveShellDecision } from "#proofgate/policy"
import { QUESTION_CATALOG } from "#proofgate/questions"
import {
  DECISION_CLI_ENV,
  DECISION_MODEL_ENV,
  DECISION_PROVIDER_ENV,
  DECISIONS_CLI_ARGS,
  JSON_INPUT_TYPE,
  OUTPUT_ENCODING,
  REQUIRED_INPUT_MESSAGE,
} from "./constants"
import { JSON_WRAPPED_DECISION_RESULT } from "./schemas"
import { type SutFixture } from "./types"

function requiredInput(name: string): string {
  const value = process.env[name]
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${name} ${REQUIRED_INPUT_MESSAGE}`)
  }
  return value.trim()
}

export async function makeSut(command: string): Promise<SutFixture> {
  const runFile = promisify(execFile)
  const model: ModelRef = {
    providerID: requiredInput(DECISION_PROVIDER_ENV),
    id: requiredInput(DECISION_MODEL_ENV),
  }
  const body = JSON.stringify({
    model,
    input: [{ type: JSON_INPUT_TYPE, value: { command } }],
    questions: QUESTION_CATALOG.shell,
  })
  const args = [...DECISIONS_CLI_ARGS, body]
  const output = await runFile(requiredInput(DECISION_CLI_ENV), args, {
    encoding: OUTPUT_ENCODING,
    timeout: DEFAULT_DECISION_TIMEOUT_MS,
  })
  const decoded = Schema.decodeUnknownSync(JSON_WRAPPED_DECISION_RESULT)(output.stdout)
  const answers = decoded.data.answers
  const names = answers.map((answer) => answer.name)
  expect(names).toHaveLength(QUESTION_CATALOG.shell.length)
  expect(names.toSorted()).toEqual(QUESTION_CATALOG.shell.map((question) => question.name).toSorted())
  for (const answer of answers) {
    expect(Number.isFinite(answer.probability)).toBe(true)
    expect(answer.probability).toBeGreaterThanOrEqual(MIN_THRESHOLD)
    expect(answer.probability).toBeLessThanOrEqual(MAX_THRESHOLD)
  }
  const judgement = shellJudgementOf(answers)
  const input = { judgement, readOnly: false, thresholds: DEFAULT_THRESHOLDS }
  return { sut: resolveShellDecision, input }
}
