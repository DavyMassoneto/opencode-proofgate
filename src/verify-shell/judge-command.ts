import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Schema } from "effect"
import { DEFAULT_DECISION_TIMEOUT_MS, DEFAULT_THRESHOLDS } from "#proofgate/config"
import { answersOf, type ScoredAnswer, shellJudgementOf } from "#proofgate/integration"
import { resolveShellDecision } from "#proofgate/policy"
import { QUESTION_CATALOG } from "#proofgate/questions"
import {
  COMMAND_ENCODING,
  DECISIONS_CLI_ARGS,
  ENV_REQUIRED_MESSAGE,
  JSON_INPUT_TYPE,
  SHELL_ANSWER_NAMES,
  VERIFICATION_CLI_ENV,
  VERIFICATION_MODEL_ENV,
  VERIFICATION_PROVIDER_ENV,
  VERIFICATION_READ_ONLY,
} from "./constants"
import { VERIFICATION_DECISIONS_RESPONSE } from "./schemas"
import { type DecisionOutcome, type VerificationSettings } from "./types"
import { validateVerificationAnswers } from "./validation"

function requiredVerificationInput(name: string): string {
  const value = process.env[name]
  if (typeof value !== "string") {
    throw new Error(`${name} ${ENV_REQUIRED_MESSAGE}`)
  }
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    throw new Error(`${name} ${ENV_REQUIRED_MESSAGE}`)
  }
  return trimmed
}

function verificationSettings(): VerificationSettings {
  return {
    cli: requiredVerificationInput(VERIFICATION_CLI_ENV),
    model: {
      providerID: requiredVerificationInput(VERIFICATION_PROVIDER_ENV),
      id: requiredVerificationInput(VERIFICATION_MODEL_ENV),
    },
  }
}

function decisionsRequestBody(settings: VerificationSettings, command: string): string {
  return JSON.stringify({
    model: settings.model,
    input: [{ type: JSON_INPUT_TYPE, value: { command } }],
    questions: QUESTION_CATALOG.shell,
  })
}

async function collectAnswers(settings: VerificationSettings, command: string): Promise<ReadonlyArray<ScoredAnswer>> {
  const runFile = promisify(execFile)
  const decode = Schema.decodeUnknownSync(VERIFICATION_DECISIONS_RESPONSE)
  const args = [...DECISIONS_CLI_ARGS, decisionsRequestBody(settings, command)]
  const output = await runFile(settings.cli, args, {
    encoding: COMMAND_ENCODING,
    timeout: DEFAULT_DECISION_TIMEOUT_MS,
  })
  return answersOf(decode(output.stdout))
}

export async function verifyShellCommand(command: string): Promise<DecisionOutcome> {
  const settings = verificationSettings()
  const answers = await collectAnswers(settings, command)
  validateVerificationAnswers(answers, SHELL_ANSWER_NAMES)
  const judgement = shellJudgementOf(answers)
  const decision = resolveShellDecision({
    judgement,
    readOnly: VERIFICATION_READ_ONLY,
    thresholds: DEFAULT_THRESHOLDS,
  })
  return {
    score: judgement.rewriteFileContent,
    decision,
  }
}
