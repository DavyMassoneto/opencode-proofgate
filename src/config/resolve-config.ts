import { type Plugin } from "@opencode/plugin"
import { Option, Schema } from "effect"
import {
  DEFAULT_DECISION_TIMEOUT_MS,
  DEFAULT_LANGUAGE,
  DEFAULT_MAX_GATE_CONTINUATIONS,
  DEFAULT_MODEL,
  DEFAULT_READ_ONLY_AGENTS,
  DEFAULT_SHELL_CACHE_SIZE,
  DEFAULT_THRESHOLDS,
  LANGUAGE_EN,
  LANGUAGE_PT_BR,
  MAX_DECISION_TIMEOUT_MS,
  MAX_GATE_CONTINUATIONS,
  MAX_SHELL_CACHE_SIZE,
  MAX_THRESHOLD,
  MIN_DECISION_TIMEOUT_MS,
  MIN_GATE_CONTINUATIONS,
  MIN_SHELL_CACHE_SIZE,
  MIN_THRESHOLD,
} from "./constants"
import { isIntegerInRange } from "./predicates"
import { OPTIONS } from "./schemas"
import {
  type DecodedModel,
  type DecodedOptions,
  type DecodedThresholds,
  type GuardConfig,
  type Language,
  type ModelRef,
  type ThresholdKey,
  type Thresholds,
} from "./types"

export function resolveConfig(raw: Plugin.Context["options"]): GuardConfig {
  const decoded = Schema.decodeUnknownOption(OPTIONS)(raw)
  if (Option.isSome(decoded)) {
    return configOf(decoded.value)
  }
  return defaultConfig()
}

function defaultConfig(): GuardConfig {
  return {
    model: { providerID: DEFAULT_MODEL.providerID, id: DEFAULT_MODEL.id },
    language: DEFAULT_LANGUAGE,
    readOnlyAgents: new Set<string>(DEFAULT_READ_ONLY_AGENTS),
    thresholds: resolveThresholds(),
    maxGateContinuations: DEFAULT_MAX_GATE_CONTINUATIONS,
    decisionTimeoutMs: DEFAULT_DECISION_TIMEOUT_MS,
    shellCacheSize: DEFAULT_SHELL_CACHE_SIZE,
  }
}

function configOf(options: DecodedOptions): GuardConfig {
  return {
    model: resolveModel(options.model),
    language: resolveLanguage(options.language),
    readOnlyAgents: resolveAgents(options.readOnlyAgents),
    thresholds: resolveThresholds(options.thresholds),
    maxGateContinuations: resolveGateContinuations(options.maxGateContinuations),
    decisionTimeoutMs: resolveTimeout(options.decisionTimeoutMs),
    shellCacheSize: resolveCacheSize(options.shellCacheSize),
  }
}

function resolveModel(input?: DecodedModel): ModelRef {
  if (input && input.providerID.length > 0 && input.id.length > 0) {
    return { providerID: input.providerID, id: input.id }
  }
  return { providerID: DEFAULT_MODEL.providerID, id: DEFAULT_MODEL.id }
}

function resolveLanguage(value?: string): Language {
  if (value === LANGUAGE_PT_BR) {
    return LANGUAGE_PT_BR
  }
  if (value === LANGUAGE_EN) {
    return LANGUAGE_EN
  }
  return DEFAULT_LANGUAGE
}

function resolveAgents(value?: ReadonlyArray<string>): ReadonlySet<string> {
  if (value && value.length > 0) {
    return new Set<string>(value)
  }
  return new Set<string>(DEFAULT_READ_ONLY_AGENTS)
}

function resolveThresholds(input?: DecodedThresholds): Thresholds {
  return {
    rewriteFileContent: thresholdOf("rewriteFileContent", input),
    mutatesForReadOnly: thresholdOf("mutatesForReadOnly", input),
    destructive: thresholdOf("destructive", input),
    installsOrMoves: thresholdOf("installsOrMoves", input),
    requiresVerification: thresholdOf("requiresVerification", input),
    exercisesChange: thresholdOf("exercisesChange", input),
    verificationSucceeded: thresholdOf("verificationSucceeded", input),
    unverifiedStop: thresholdOf("unverifiedStop", input),
    blockedOnUser: thresholdOf("blockedOnUser", input),
    asksQuestion: thresholdOf("asksQuestion", input),
    blockedOutsideScope: thresholdOf("blockedOutsideScope", input),
  }
}

function thresholdOf(key: ThresholdKey, input?: DecodedThresholds): number {
  const fallback = DEFAULT_THRESHOLDS[key]
  if (!input) {
    return fallback
  }
  const value = input[key]
  if (typeof value !== "number") {
    return fallback
  }
  if (!Number.isFinite(value) || value < MIN_THRESHOLD || value > MAX_THRESHOLD) {
    return fallback
  }
  return value
}

function resolveGateContinuations(value?: number): number {
  if (typeof value === "number" && isIntegerInRange(value, MIN_GATE_CONTINUATIONS, MAX_GATE_CONTINUATIONS)) {
    return value
  }
  return DEFAULT_MAX_GATE_CONTINUATIONS
}

function resolveTimeout(value?: number): number {
  if (typeof value === "number" && isIntegerInRange(value, MIN_DECISION_TIMEOUT_MS, MAX_DECISION_TIMEOUT_MS)) {
    return value
  }
  return DEFAULT_DECISION_TIMEOUT_MS
}

function resolveCacheSize(value?: number): number {
  if (typeof value === "number" && isIntegerInRange(value, MIN_SHELL_CACHE_SIZE, MAX_SHELL_CACHE_SIZE)) {
    return value
  }
  return DEFAULT_SHELL_CACHE_SIZE
}
