import { SHELL_ALLOW, SHELL_ASK, SHELL_DENY, SHELL_UNCHANGED, TURN_CONTINUE, TURN_STOP } from "./constants"
import {
  hasPendingTargets,
  isContinuationLimitReached,
  isDestructiveHigh,
  isFileRewriteHigh,
  isLegitimateStop,
  isReadOnlyViolation,
  isUnverifiedStop,
} from "./predicates"
import { type ShellDecision, type ShellPolicyInput, type TurnEndDecision, type TurnEndInput } from "./types"

export function resolveShellDecision(input: ShellPolicyInput): ShellDecision {
  if (isFileRewriteHigh(input.judgement, input.thresholds)) {
    return { kind: SHELL_DENY, reason: "writeViaShell" }
  }
  if (input.readOnly && isReadOnlyViolation(input.judgement, input.thresholds)) {
    return { kind: SHELL_DENY, reason: "readOnlyMutation" }
  }
  if (input.readOnly) {
    return { kind: SHELL_ALLOW, reason: "none" }
  }
  if (isDestructiveHigh(input.judgement, input.thresholds)) {
    return { kind: SHELL_ASK, reason: "destructive" }
  }
  return { kind: SHELL_UNCHANGED, reason: "none" }
}

export function resolveShellUnavailable(readOnly: boolean): ShellDecision {
  if (readOnly) {
    return { kind: SHELL_DENY, reason: "judgeUnavailable" }
  }
  return { kind: SHELL_UNCHANGED, reason: "none" }
}

export function resolveTurnEnd(input: TurnEndInput): TurnEndDecision {
  if (isContinuationLimitReached(input.gateCount, input.maxContinuations)) {
    return { kind: TURN_STOP, reason: "limit" }
  }
  if (isLegitimateStop(input.judgement, input.subagent, input.thresholds)) {
    return { kind: TURN_STOP, reason: "blocked" }
  }
  if (hasPendingTargets(input.pendingCount)) {
    return { kind: TURN_CONTINUE, reason: "pending" }
  }
  if (isUnverifiedStop(input.judgement, input.thresholds)) {
    return { kind: TURN_CONTINUE, reason: "unverified" }
  }
  return { kind: TURN_STOP, reason: "none" }
}
