import { type Schema } from "effect"
import { type TOOL_RESULT } from "#proofgate/classify"
import {
  type EditJudgement,
  type IdleJudgement,
  type ShellJudgement,
  type VerificationJudgement,
} from "#proofgate/policy"

export const MISSING_SCORE = 0

export const EMPTY_RESULT: Schema.Schema.Type<typeof TOOL_RESULT> = {}

export const EMPTY_SHELL_JUDGEMENT: ShellJudgement = {
  rewriteFileContent: 0,
  modifiesRepoOrPackages: 0,
  destructive: 0,
  installsOrMoves: 0,
}

export const EMPTY_EDIT_JUDGEMENT: EditJudgement = { requiresVerification: 0 }

export const EMPTY_VERIFICATION_JUDGEMENT: VerificationJudgement = {
  exercisesChange: 0,
  verificationSucceeded: 0,
}

export const EMPTY_IDLE_JUDGEMENT: IdleJudgement = {
  reportsUnverifiedWork: 0,
  blockedOnUser: 0,
  asksQuestion: 0,
  blockedOutsideScope: 0,
}

export const TARGET_SEPARATOR = ", "

export const OBLIGATION_HEAD_LENGTH = 300

export const OBLIGATION_TAIL_LENGTH = 300

export const OBLIGATION_ID_SEPARATOR = ":"
