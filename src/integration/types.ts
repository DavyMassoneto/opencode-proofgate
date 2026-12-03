import { type Plugin } from "@opencode/plugin"
import { type GuardConfig } from "#proofgate/config"
import { type MessageTexts } from "#proofgate/messages"
import { type ShellJudgement } from "#proofgate/policy"
import { type PredicateQuestion } from "#proofgate/questions"
import { type GuardStateStore } from "#proofgate/state"

export type GuardHost = Plugin.Context

export type SessionID = Parameters<GuardHost["session"]["context"]>[0]["sessionID"]

type DecisionPart = Parameters<GuardHost["experimental"]["generate"]["decisions"]>[0]["input"][number]

export interface JsonDecisionPart {
  type: "json"
}

export type DecisionPayload = Extract<DecisionPart, JsonDecisionPart>["value"]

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
  baseDirectory: string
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
