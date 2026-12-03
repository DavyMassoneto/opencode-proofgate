import { type Schema } from "effect"
import { type MODEL_OPTIONS, type OPTIONS, type THRESHOLD_OPTIONS } from "./schemas"

export type Language = "en" | "pt-BR"

export type ThresholdKey =
  | "rewriteFileContent"
  | "mutatesForReadOnly"
  | "destructive"
  | "installsOrMoves"
  | "requiresVerification"
  | "exercisesChange"
  | "verificationSucceeded"
  | "unverifiedStop"
  | "blockedOnUser"
  | "asksQuestion"
  | "blockedOutsideScope"

export type DecodedOptions = Schema.Schema.Type<typeof OPTIONS>

export type DecodedThresholds = Schema.Schema.Type<typeof THRESHOLD_OPTIONS>

export type DecodedModel = Schema.Schema.Type<typeof MODEL_OPTIONS>

export interface ModelRef {
  providerID: string
  id: string
}

export interface Thresholds {
  rewriteFileContent: number
  mutatesForReadOnly: number
  destructive: number
  installsOrMoves: number
  requiresVerification: number
  exercisesChange: number
  verificationSucceeded: number
  unverifiedStop: number
  blockedOnUser: number
  asksQuestion: number
  blockedOutsideScope: number
}

export interface NumberField {
  valid: boolean
  value: number
}

export interface GuardConfig {
  model: ModelRef
  language: Language
  readOnlyAgents: ReadonlySet<string>
  thresholds: Thresholds
  maxGateContinuations: number
  decisionTimeoutMs: number
  shellCacheSize: number
}
