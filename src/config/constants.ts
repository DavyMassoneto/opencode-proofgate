import { type Language, type ModelRef, type Thresholds } from "./types"

export const LANGUAGE_EN: Language = "en"

export const LANGUAGE_PT_BR: Language = "pt-BR"

export const DEFAULT_LANGUAGE: Language = LANGUAGE_PT_BR

export const DEFAULT_MODEL: ModelRef = { providerID: "typesafe", id: "jev-latest" }

export const DEFAULT_READ_ONLY_AGENTS: ReadonlyArray<string> = [
  "plan",
  "reviewer",
  "verifier",
  "debugger",
  "explore",
  "spec-mapper",
]

export const MIN_THRESHOLD = 0

export const MAX_THRESHOLD = 1

export const DEFAULT_THRESHOLDS: Thresholds = {
  rewriteFileContent: 0.75,
  mutatesForReadOnly: 0.3,
  destructive: 0.7,
  installsOrMoves: 0.75,
  requiresVerification: 0.7,
  exercisesChange: 0.65,
  verificationSucceeded: 0.65,
  unverifiedStop: 0.75,
  blockedOnUser: 0.6,
  asksQuestion: 0.75,
  blockedOutsideScope: 0.65,
}

export const DEFAULT_MAX_GATE_CONTINUATIONS = 2

export const MIN_GATE_CONTINUATIONS = 0

export const MAX_GATE_CONTINUATIONS = 10

export const DEFAULT_DECISION_TIMEOUT_MS = 6000

export const MIN_DECISION_TIMEOUT_MS = 500

export const MAX_DECISION_TIMEOUT_MS = 120000

export const DEFAULT_SHELL_CACHE_SIZE = 256

export const MIN_SHELL_CACHE_SIZE = 10

export const MAX_SHELL_CACHE_SIZE = 5000
