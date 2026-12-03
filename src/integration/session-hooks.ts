import { Option, Schema } from "effect"
import {
  analyzeTailMessages,
  excerptMiddle,
  MESSAGE_HEAD_LENGTH,
  MESSAGE_TAIL_LENGTH,
  type TAIL_MESSAGE,
  TAIL_MESSAGES,
} from "#proofgate/classify"
import { GATE_TAG, withTargets } from "#proofgate/messages"
import { type BackgroundJob, hasRunningBackgroundJob, resolveTurnEnd, TURN_CONTINUE } from "#proofgate/policy"
import { QUESTION_CATALOG } from "#proofgate/questions"
import { TARGET_SEPARATOR } from "./constants"
import { ignoreFailure } from "./failure"
import { idleJudgementOf } from "./judgement"
import { isSubagent } from "./predicates"
import { type DecisionPayload, type GuardHost, type GuardRuntime, type SessionID } from "./types"

export function registerSessionHooks(host: GuardHost, runtime: GuardRuntime): void {
  host.session
    .hook("prompt", (event) => {
      runtime.store.clear(event.sessionID)
    })
    .catch(ignoreFailure)
  host.session
    .hook("context", async (event) => {
      const targets = await pendingTargetsOf(runtime, event.sessionID)
      if (targets.length > 0) {
        event.system.push({
          type: "text",
          text: withTargets(runtime.messages.advisory, targets.join(TARGET_SEPARATOR)),
        })
      }
    })
    .catch(ignoreFailure)
  host.session
    .hook("experimental.idle", (event) => gateTurnEnd(host, runtime, event.sessionID, event.background))
    .catch(ignoreFailure)
}

async function pendingTargetsOf(runtime: GuardRuntime, sessionID: SessionID): Promise<ReadonlyArray<string>> {
  const state = runtime.store.get(sessionID)
  runtime.store.pruneDeleted(state, runtime.baseDirectory)
  return [...state.targets]
}

async function gateTurnEnd(
  host: GuardHost,
  runtime: GuardRuntime,
  sessionID: SessionID,
  background: ReadonlyArray<BackgroundJob>,
): Promise<void> {
  if (!hasRunningBackgroundJob(background, sessionID)) {
    await evaluateTurnEnd(host, runtime, sessionID)
  }
}

async function evaluateTurnEnd(host: GuardHost, runtime: GuardRuntime, sessionID: SessionID): Promise<void> {
  const messages = await readContext(host, sessionID)
  const tail = analyzeTailMessages(messages, GATE_TAG)
  const state = runtime.store.get(sessionID)
  runtime.store.pruneDeleted(state, runtime.baseDirectory)
  const subagent = await isSubagent(host, tail.lastAgent)
  const payload: DecisionPayload = {
    pending_files: [...state.targets],
    assistant_message: excerptMiddle(tail.assistantText, MESSAGE_HEAD_LENGTH, MESSAGE_TAIL_LENGTH),
  }
  const result = await runtime.judge(payload, QUESTION_CATALOG.idle)
  if (result.ok) {
    const decision = resolveTurnEnd({
      judgement: idleJudgementOf(result.answers),
      pendingCount: state.targets.size,
      gateCount: tail.gateCount,
      maxContinuations: runtime.config.maxGateContinuations,
      subagent,
      thresholds: runtime.config.thresholds,
    })
    if (decision.kind === TURN_CONTINUE) {
      await continueTurn(host, runtime, sessionID, state.targets)
    } else if (decision.reason === "blocked") {
      state.targets.clear()
    }
  }
}

async function continueTurn(
  host: GuardHost,
  runtime: GuardRuntime,
  sessionID: SessionID,
  targets: ReadonlySet<string>,
): Promise<void> {
  const list = [...targets].join(TARGET_SEPARATOR)
  const text =
    list.length > 0 ? withTargets(runtime.messages.continuation, list) : runtime.messages.continuationNoTargets
  await host.session.synthetic({ sessionID, text })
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
