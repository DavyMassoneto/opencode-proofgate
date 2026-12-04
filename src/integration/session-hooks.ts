import { Option, Schema } from "effect"
import {
  analyzeTailMessages,
  excerptMiddle,
  MESSAGE_HEAD_LENGTH,
  MESSAGE_TAIL_LENGTH,
  type TAIL_MESSAGE,
  TAIL_MESSAGES,
  type TailAnalysis,
} from "#proofgate/classify"
import { GATE_TAG, withCount, withObligationData, withTargets } from "#proofgate/messages"
import { type BackgroundJob, hasRunningBackgroundJob, isUnverifiedStop, TURN_CONTINUE } from "#proofgate/policy"
import { QUESTION_CATALOG } from "#proofgate/questions"
import { rememberObligation, type SessionState } from "#proofgate/state"
import { OBLIGATION_HEAD_LENGTH, OBLIGATION_ID_SEPARATOR, OBLIGATION_TAIL_LENGTH, TARGET_SEPARATOR } from "./constants"
import { ignoreFailure } from "./failure"
import { idleJudgementOf } from "./judgement"
import { isSubagent } from "./predicates"
import { resolveTurnEndGate } from "./turn-end"
import { type DecisionPayload, type GuardHost, type GuardRuntime, type SessionID, type SystemTextPart } from "./types"

export function registerSessionHooks(host: GuardHost, runtime: GuardRuntime): void {
  host.session
    .hook("context", (event) => {
      pushAdvisories(event.system, runtime, runtime.store.get(event.sessionID))
    })
    .catch(ignoreFailure)
  host.session
    .hook("experimental.idle", (event) => gateTurnEnd(host, runtime, event.sessionID, event.background))
    .catch(ignoreFailure)
}

function pushAdvisories(system: Array<SystemTextPart>, runtime: GuardRuntime, state: SessionState): void {
  const targets = [...state.targets.keys()]
  if (targets.length > 0) {
    system.push({ type: "text", text: withTargets(runtime.messages.advisory, targets.join(TARGET_SEPARATOR)) })
  }
  const work = [...state.obligations.values()].map((obligation) =>
    withObligationData(runtime.messages.obligationItem, obligation.request, obligation.excerpt),
  )
  if (work.length > 0) {
    const text = withTargets(withCount(runtime.messages.advisoryWork, work.length), work.join(TARGET_SEPARATOR))
    system.push({ type: "text", text })
  }
}

async function gateTurnEnd(
  host: GuardHost,
  runtime: GuardRuntime,
  sessionID: SessionID,
  background: ReadonlyArray<BackgroundJob>,
): Promise<void> {
  if (runtime.config.maxGateContinuations > 0) {
    const paused = hasRunningBackgroundJob(background, sessionID)
    await evaluateTurnEnd(host, runtime, sessionID, paused)
  }
}

async function evaluateTurnEnd(
  host: GuardHost,
  runtime: GuardRuntime,
  sessionID: SessionID,
  paused: boolean,
): Promise<void> {
  const messages = await readContext(host, sessionID)
  const tail = analyzeTailMessages(messages, GATE_TAG)
  const state = runtime.store.get(sessionID)
  const subagent = await isSubagent(host, tail.lastAgent)
  const payload: DecisionPayload = {
    user_request: excerptMiddle(tail.userText, MESSAGE_HEAD_LENGTH, MESSAGE_TAIL_LENGTH),
    assistant_message: excerptMiddle(tail.assistantText, MESSAGE_HEAD_LENGTH, MESSAGE_TAIL_LENGTH),
    pending_files: [...state.targets.keys()],
    pending_work: [...state.obligations.values()].map((obligation) => obligation.excerpt),
  }
  const result = await runtime.judge(payload, QUESTION_CATALOG.idle)
  if (result.ok) {
    const judgement = idleJudgementOf(result.answers)
    const admissionID = isUnverifiedStop(judgement, runtime.config.thresholds) ? rememberAdmission(state, tail) : ""
    const admissionSettled = admissionID.length > 0 && state.settledAdmissions.has(admissionID)
    const decision = resolveTurnEndGate({
      judgement,
      subagent,
      thresholds: runtime.config.thresholds,
      gateCount: tail.gateCount,
      maxContinuations: runtime.config.maxGateContinuations,
      pendingCount: state.targets.size + state.obligations.size,
      admissionSettled,
      paused,
    })
    if (decision.kind === TURN_CONTINUE) {
      await continueTurn(host, runtime, sessionID, state)
    }
  }
}

function rememberAdmission(state: SessionState, tail: TailAnalysis): string {
  const request = excerptMiddle(tail.userText, OBLIGATION_HEAD_LENGTH, OBLIGATION_TAIL_LENGTH)
  const excerpt = excerptMiddle(tail.assistantText, OBLIGATION_HEAD_LENGTH, OBLIGATION_TAIL_LENGTH)
  if (
    request.length > 0 &&
    excerpt.length > 0 &&
    typeof tail.userMessageID === "string" &&
    tail.userMessageID.length > 0 &&
    typeof tail.assistantMessageID === "string" &&
    tail.assistantMessageID.length > 0
  ) {
    const id = obligationIDOf(tail.userMessageID, tail.assistantMessageID)
    rememberObligation(state, {
      id,
      requestID: tail.userMessageID,
      messageID: tail.assistantMessageID,
      request,
      excerpt,
    })
    return id
  }
  return ""
}

function obligationIDOf(requestID: string, messageID: string): string {
  return `${requestID}${OBLIGATION_ID_SEPARATOR}${messageID}`
}

async function continueTurn(
  host: GuardHost,
  runtime: GuardRuntime,
  sessionID: SessionID,
  state: SessionState,
): Promise<void> {
  const targets = [...state.targets.keys()]
  const text = continuationText(runtime, targets, state.obligations.size)
  await host.session.synthetic({ sessionID, text })
}

function continuationText(runtime: GuardRuntime, targets: ReadonlyArray<string>, obligationCount: number): string {
  const parts: Array<string> = []
  if (targets.length > 0) {
    parts.push(withTargets(runtime.messages.continuation, targets.join(TARGET_SEPARATOR)))
  }
  if (obligationCount > 0) {
    const work = withCount(runtime.messages.continuationWork, obligationCount)
    if (parts.length > 0) {
      parts.push(work)
    } else {
      parts.push(`${GATE_TAG} ${work}`)
    }
  }
  if (parts.length === 0) {
    return runtime.messages.continuationNoTargets
  }
  return parts.join(" ")
}

async function readContext(
  host: GuardHost,
  sessionID: SessionID,
): Promise<ReadonlyArray<Schema.Schema.Type<typeof TAIL_MESSAGE>>> {
  try {
    const messages = await host.session.context({ sessionID })
    const decoded = Schema.decodeUnknownOption(TAIL_MESSAGES)(messages)
    if (Option.isSome(decoded)) {
      return decoded.value
    }
    return []
  } catch {
    return []
  }
}
