import { Schema } from "effect"

export const THRESHOLD_OPTIONS = Schema.Struct({
  rewriteFileContent: Schema.optional(Schema.Number),
  mutatesForReadOnly: Schema.optional(Schema.Number),
  destructive: Schema.optional(Schema.Number),
  installsOrMoves: Schema.optional(Schema.Number),
  requiresVerification: Schema.optional(Schema.Number),
  exercisesChange: Schema.optional(Schema.Number),
  verificationSucceeded: Schema.optional(Schema.Number),
  unverifiedStop: Schema.optional(Schema.Number),
  blockedOnUser: Schema.optional(Schema.Number),
  asksQuestion: Schema.optional(Schema.Number),
  blockedOutsideScope: Schema.optional(Schema.Number),
})

export const MODEL_OPTIONS = Schema.Struct({
  providerID: Schema.String,
  id: Schema.String,
})

export const OPTIONS = Schema.Struct({
  model: Schema.optional(MODEL_OPTIONS),
  language: Schema.optional(Schema.String),
  readOnlyAgents: Schema.optional(Schema.Array(Schema.String)),
  thresholds: Schema.optional(THRESHOLD_OPTIONS),
  maxGateContinuations: Schema.optional(Schema.Number),
  decisionTimeoutMs: Schema.optional(Schema.Number),
  shellCacheSize: Schema.optional(Schema.Number),
})
