import { type Plugin } from "@opencode/plugin"
import { type GuardConfig, type Thresholds } from "#proofgate/config"
import { type MessageTexts } from "#proofgate/messages"
import { type IdleJudgement, type ShellJudgement } from "#proofgate/policy"
import { type PredicateQuestion } from "#proofgate/questions"
import { type GuardStateStore } from "#proofgate/state"

export type GuardHost = Plugin.Context

export type SessionID = Parameters<GuardHost["session"]["context"]>[0]["sessionID"]

type DecisionPart = Parameters<GuardHost["experimental"]["generate"]["decisions"]>[0]["input"][number]

export interface JsonDecisionPart {
  type: "json"
}

export type DecisionPayload = Extract<DecisionPart, JsonDecisionPart>["value"]

export interface SystemTextPart {
  type: "text"
  text: string
}

export interface TurnEndGateInput {
  judgement: IdleJudgement
  subagent: boolean
  thresholds: Thresholds
  gateCount: number
  maxContinuations: number
  pendingCount: number
  admissionSettled: boolean
  paused: boolean
}

export interface ScoredAnswer {
  name: string
  probability: number
}

export interface JudgementResult {
  ok: boolean
  answers: ReadonlyArray<ScoredAnswer>
}

export type JudgementPort = (
  payload: DecisionPayload,
  questions: ReadonlyArray<PredicateQuestion>,
) => Promise<JudgementResult>

export interface GuardRuntime {
  config: GuardConfig
  messages: MessageTexts
  store: GuardStateStore
  judge: JudgementPort
  shellCache: Map<string, ShellJudgement>
}

export interface ToolInputView {
  path?: string
  filePath?: string
  patchText?: string
  newString?: string
  content?: string
  command?: string
  background?: boolean
  code?: string
}

export interface ShellLookup {
  ok: boolean
  judgement: ShellJudgement
}
