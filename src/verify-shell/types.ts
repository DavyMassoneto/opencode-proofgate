import { type ShellDecision } from "#proofgate/policy"

export interface VerificationModel {
  providerID: string
  id: string
}

export interface VerificationSettings {
  cli: string
  model: VerificationModel
}

export interface DecisionOutcome {
  score: number
  decision: ShellDecision
}
