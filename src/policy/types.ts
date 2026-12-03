import { type Thresholds } from "#proofgate/config"

export interface ShellJudgement {
  rewriteFileContent: number
  modifiesRepoOrPackages: number
  destructive: number
  installsOrMoves: number
}

export interface EditJudgement {
  requiresVerification: number
}

export interface VerificationJudgement {
  exercisesChange: number
  verificationSucceeded: number
}

export interface IdleJudgement {
  reportsUnverifiedWork: number
  blockedOnUser: number
  asksQuestion: number
  blockedOutsideScope: number
}

export type ShellDecisionKind = "allow" | "deny" | "ask" | "unchanged"

export type ShellDecisionReason = "none" | "writeViaShell" | "readOnlyMutation" | "destructive" | "judgeUnavailable"

export interface ShellDecision {
  kind: ShellDecisionKind
  reason: ShellDecisionReason
}

export interface ShellPolicyInput {
  judgement: ShellJudgement
  readOnly: boolean
  thresholds: Thresholds
}

export type TurnEndKind = "continue" | "stop"

export type TurnEndReason = "none" | "pending" | "unverified" | "limit" | "blocked"

export interface TurnEndInput {
  judgement: IdleJudgement
  pendingCount: number
  gateCount: number
  maxContinuations: number
  subagent: boolean
  thresholds: Thresholds
}

export interface TurnEndDecision {
  kind: TurnEndKind
  reason: TurnEndReason
}

export interface BackgroundJob {
  kind: string
  sessionID?: string
}
