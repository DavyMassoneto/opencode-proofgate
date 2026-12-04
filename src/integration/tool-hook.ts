import { Option, type Schema, Schema as SchemaModule } from "effect"
import {
  CODE_HEAD_LENGTH,
  CODE_TAIL_LENGTH,
  excerptMiddle,
  extractEditedPaths,
  extractEditSummary,
  extractResultEvidence,
  pendingLabelOf,
  shellTargetOf,
  TOOL_RESULT,
} from "#proofgate/classify"
import { isInstallOrMoveHigh, isVerificationRequired, type VerificationJudgement } from "#proofgate/policy"
import { QUESTION_CATALOG } from "#proofgate/questions"
import { type DebtSnapshot, debtSnapshotOf, rememberTarget, type SessionState } from "#proofgate/state"
import { EMPTY_RESULT, EMPTY_VERIFICATION_JUDGEMENT } from "./constants"
import { ignoreFailure } from "./failure"
import { editJudgementOf, verificationJudgementOf } from "./judgement"
import { TOOL_INPUT } from "./schemas"
import { settleObligation, settleTargets } from "./settlement"
import { judgeShell } from "./shell-judge"
import { type DecisionPayload, type GuardHost, type GuardRuntime } from "./types"

export function registerToolHook(host: GuardHost, runtime: GuardRuntime): void {
  host.tool
    .hook("execute.after", async (event) => {
      if (event.status === "completed" && "result" in event) {
        const state = runtime.store.get(event.sessionID)
        const snapshot = debtSnapshotOf(state)
        const input = SchemaModule.decodeUnknownOption(TOOL_INPUT)(event.input)
        if (Option.isSome(input)) {
          const result = SchemaModule.decodeUnknownOption(TOOL_RESULT)(event.result)
          const view = Option.isSome(result) ? result.value : EMPTY_RESULT
          await observeTool(runtime, state, snapshot, event.tool, input.value, view)
        }
      }
    })
    .catch(ignoreFailure)
}

async function observeTool(
  runtime: GuardRuntime,
  state: SessionState,
  snapshot: DebtSnapshot,
  tool: string,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  if (tool === "edit" || tool === "write" || tool === "patch") {
    await trackEdit(runtime, state, tool, input)
  } else if (tool === "shell") {
    await trackShell(runtime, state, snapshot, input, result)
  } else if (tool === "execute") {
    await trackExecute(runtime, state, snapshot, input, result)
  }
}

async function trackEdit(
  runtime: GuardRuntime,
  state: SessionState,
  tool: string,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
): Promise<void> {
  const targets = extractEditedPaths(tool, input)
  const summary = extractEditSummary(tool, input)
  for (const target of targets) {
    const result = await runtime.judge({ path: target, summary }, QUESTION_CATALOG.edit)
    if (result.ok && isVerificationRequired(editJudgementOf(result.answers), runtime.config.thresholds)) {
      rememberTarget(state, target)
    }
  }
}

async function trackShell(
  runtime: GuardRuntime,
  state: SessionState,
  snapshot: DebtSnapshot,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  if (input.background !== true) {
    const command = shellTargetOf(input)
    if (command.length > 0) {
      await trackShellCommand(runtime, state, snapshot, command, result)
    }
  }
}

async function trackShellCommand(
  runtime: GuardRuntime,
  state: SessionState,
  snapshot: DebtSnapshot,
  command: string,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  const lookup = await judgeShell(runtime, command)
  await verifyDebt(runtime, state, snapshot, command, result)
  if (state.targets.size > 0 && lookup.ok && isInstallOrMoveHigh(lookup.judgement, runtime.config.thresholds)) {
    rememberTarget(state, pendingLabelOf(command))
  }
}

async function verifyDebt(
  runtime: GuardRuntime,
  state: SessionState,
  snapshot: DebtSnapshot,
  command: string,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  const evidence = extractResultEvidence(result)
  if (!evidence.exitFailed && evidence.text.length > 0) {
    await settleFromEvidence(runtime, state, snapshot, command, evidence.text)
  }
}

async function settleFromEvidence(
  runtime: GuardRuntime,
  state: SessionState,
  snapshot: DebtSnapshot,
  command: string,
  output: string,
): Promise<void> {
  if (snapshot.targets.length > 0) {
    const payload: DecisionPayload = {
      user_request: "",
      pending_files: snapshot.targets.map((target) => target.path),
      pending_work: [],
      command,
      output_excerpt: output,
    }
    const judgement = await verifyWith(runtime, payload)
    settleTargets(state, snapshot.targets, judgement, runtime.config.thresholds)
  }
  for (const obligation of snapshot.obligations) {
    const payload: DecisionPayload = {
      user_request: obligation.request,
      pending_files: [],
      pending_work: [obligation.excerpt],
      command,
      output_excerpt: output,
    }
    const judgement = await verifyWith(runtime, payload)
    settleObligation(state, obligation.id, judgement, runtime.config.thresholds)
  }
}

async function verifyWith(runtime: GuardRuntime, payload: DecisionPayload): Promise<VerificationJudgement> {
  const verified = await runtime.judge(payload, QUESTION_CATALOG.verify)
  if (verified.ok) {
    return verificationJudgementOf(verified.answers)
  }
  return EMPTY_VERIFICATION_JUDGEMENT
}

async function trackExecute(
  runtime: GuardRuntime,
  state: SessionState,
  snapshot: DebtSnapshot,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  if (snapshot.targets.length > 0 || snapshot.obligations.length > 0) {
    const code = typeof input.code === "string" ? excerptMiddle(input.code, CODE_HEAD_LENGTH, CODE_TAIL_LENGTH) : ""
    if (code.length > 0) {
      await verifyDebt(runtime, state, snapshot, code, result)
    }
  }
}
