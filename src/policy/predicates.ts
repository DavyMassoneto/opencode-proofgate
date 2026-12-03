import { type Thresholds } from "#proofgate/config"
import {
  type BackgroundJob,
  type EditJudgement,
  type IdleJudgement,
  type ShellJudgement,
  type VerificationJudgement,
} from "./types"

export function isFileRewriteHigh(judgement: ShellJudgement, thresholds: Thresholds): boolean {
  return judgement.rewriteFileContent > thresholds.rewriteFileContent
}

export function isMutationHigh(judgement: ShellJudgement, thresholds: Thresholds): boolean {
  return judgement.modifiesRepoOrPackages >= thresholds.mutatesForReadOnly
}

export function isDestructiveHigh(judgement: ShellJudgement, thresholds: Thresholds): boolean {
  return judgement.destructive >= thresholds.destructive
}

export function isInstallOrMoveHigh(judgement: ShellJudgement, thresholds: Thresholds): boolean {
  return judgement.installsOrMoves > thresholds.installsOrMoves
}

export function isReadOnlyViolation(judgement: ShellJudgement, thresholds: Thresholds): boolean {
  if (isMutationHigh(judgement, thresholds)) {
    return true
  }
  return judgement.destructive >= thresholds.mutatesForReadOnly
}

export function isVerificationRequired(judgement: EditJudgement, thresholds: Thresholds): boolean {
  return judgement.requiresVerification > thresholds.requiresVerification
}

export function hasVerificationPassed(judgement: VerificationJudgement, thresholds: Thresholds): boolean {
  if (judgement.exercisesChange <= thresholds.exercisesChange) {
    return false
  }
  return judgement.verificationSucceeded > thresholds.verificationSucceeded
}

export function hasPendingTargets(pendingCount: number): boolean {
  return pendingCount > 0
}

export function isContinuationLimitReached(gateCount: number, maximum: number): boolean {
  return gateCount >= maximum
}

export function hasRunningBackgroundJob(jobs: ReadonlyArray<BackgroundJob>, sessionID: string): boolean {
  for (const job of jobs) {
    if (!isOwnedBackgroundKind(job.kind)) {
      continue
    }
    if (job.sessionID === sessionID) {
      return true
    }
  }
  return false
}

function isOwnedBackgroundKind(kind: string): boolean {
  return kind === "subagent" || kind === "shell" || kind === "codemode"
}

export function isUserBlockedStop(judgement: IdleJudgement, thresholds: Thresholds): boolean {
  return judgement.blockedOnUser > thresholds.blockedOnUser
}

export function isQuestionStop(judgement: IdleJudgement, thresholds: Thresholds): boolean {
  return judgement.asksQuestion > thresholds.asksQuestion
}

export function isSubagentScopeStop(judgement: IdleJudgement, thresholds: Thresholds): boolean {
  return judgement.blockedOutsideScope > thresholds.blockedOutsideScope
}

export function isLegitimateStop(judgement: IdleJudgement, subagent: boolean, thresholds: Thresholds): boolean {
  if (isUserBlockedStop(judgement, thresholds)) {
    return true
  }
  if (isQuestionStop(judgement, thresholds)) {
    return true
  }
  return subagent && isSubagentScopeStop(judgement, thresholds)
}

export function isUnverifiedStop(judgement: IdleJudgement, thresholds: Thresholds): boolean {
  return judgement.reportsUnverifiedWork > thresholds.unverifiedStop
}
