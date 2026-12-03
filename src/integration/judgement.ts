import {
  type EditJudgement,
  type IdleJudgement,
  type ShellJudgement,
  type VerificationJudgement,
} from "#proofgate/policy"
import {
  EDIT_REQUIRES_VERIFICATION,
  IDLE_ASKS_QUESTION,
  IDLE_BLOCKED_ON_USER,
  IDLE_BLOCKED_OUTSIDE_SCOPE,
  IDLE_UNVERIFIED,
  SHELL_DESTRUCTIVE,
  SHELL_INSTALLS_OR_MOVES,
  SHELL_MODIFIES_REPO,
  SHELL_REWRITE_FILE_CONTENT,
  VERIFY_EXERCISES_CHANGE,
  VERIFY_SUCCEEDED,
} from "#proofgate/questions"
import { MISSING_SCORE } from "./constants"
import { type ScoredAnswer } from "./types"

export function shellJudgementOf(answers: ReadonlyArray<ScoredAnswer>): ShellJudgement {
  return {
    rewriteFileContent: scoreOf(answers, SHELL_REWRITE_FILE_CONTENT),
    modifiesRepoOrPackages: scoreOf(answers, SHELL_MODIFIES_REPO),
    destructive: scoreOf(answers, SHELL_DESTRUCTIVE),
    installsOrMoves: scoreOf(answers, SHELL_INSTALLS_OR_MOVES),
  }
}

export function editJudgementOf(answers: ReadonlyArray<ScoredAnswer>): EditJudgement {
  return { requiresVerification: scoreOf(answers, EDIT_REQUIRES_VERIFICATION) }
}

export function verificationJudgementOf(answers: ReadonlyArray<ScoredAnswer>): VerificationJudgement {
  return {
    exercisesChange: scoreOf(answers, VERIFY_EXERCISES_CHANGE),
    verificationSucceeded: scoreOf(answers, VERIFY_SUCCEEDED),
  }
}

export function idleJudgementOf(answers: ReadonlyArray<ScoredAnswer>): IdleJudgement {
  return {
    reportsUnverifiedWork: scoreOf(answers, IDLE_UNVERIFIED),
    blockedOnUser: scoreOf(answers, IDLE_BLOCKED_ON_USER),
    asksQuestion: scoreOf(answers, IDLE_ASKS_QUESTION),
    blockedOutsideScope: scoreOf(answers, IDLE_BLOCKED_OUTSIDE_SCOPE),
  }
}

export function scoreOf(answers: ReadonlyArray<ScoredAnswer>, name: string): number {
  for (const answer of answers) {
    if (answer.name === name) {
      return answer.probability
    }
  }
  return MISSING_SCORE
}
