import { Option, type Schema, Schema as SchemaModule } from "effect"
import {
  CODE_HEAD_LENGTH,
  CODE_TAIL_LENGTH,
  excerptMiddle,
  extractEditedPaths,
  extractEditSummary,
  extractResultText,
  pendingLabelOf,
  shellTargetOf,
  TOOL_RESULT,
} from "#proofgate/classify"
import { hasVerificationPassed, isInstallOrMoveHigh, isVerificationRequired } from "#proofgate/policy"
import { QUESTION_CATALOG } from "#proofgate/questions"
import { EMPTY_RESULT } from "./constants"
import { ignoreFailure } from "./failure"
import { editJudgementOf, verificationJudgementOf } from "./judgement"
import { TOOL_INPUT } from "./schemas"
import { judgeShell } from "./shell-judge"
import { type DecisionPayload, type GuardHost, type GuardRuntime, type SessionID } from "./types"

export function registerToolHook(host: GuardHost, runtime: GuardRuntime): void {
  host.tool
    .hook("execute.after", async (event) => {
      if (event.status === "completed" && "result" in event) {
        const input = SchemaModule.decodeUnknownOption(TOOL_INPUT)(event.input)
        if (Option.isSome(input)) {
          const result = SchemaModule.decodeUnknownOption(TOOL_RESULT)(event.result)
          const view = Option.isSome(result) ? result.value : EMPTY_RESULT
          await observeTool(runtime, event.tool, event.sessionID, input.value, view)
        }
      }
    })
    .catch(ignoreFailure)
}

async function observeTool(
  runtime: GuardRuntime,
  tool: string,
  sessionID: SessionID,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  if (tool === "edit" || tool === "write" || tool === "patch") {
    await trackEdit(runtime, sessionID, tool, input)
  } else if (tool === "shell") {
    await trackShell(runtime, sessionID, input, result)
  } else if (tool === "execute") {
    await trackExecute(runtime, sessionID, input, result)
  }
}

async function trackEdit(
  runtime: GuardRuntime,
  sessionID: SessionID,
  tool: string,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
): Promise<void> {
  const targets = extractEditedPaths(tool, input)
  const summary = extractEditSummary(tool, input)
  for (const target of targets) {
    const result = await runtime.judge({ path: target, summary }, QUESTION_CATALOG.edit)
    if (result.ok && isVerificationRequired(editJudgementOf(result.answers), runtime.config.thresholds)) {
      runtime.store.get(sessionID).targets.add(target)
    }
  }
}

async function trackShell(
  runtime: GuardRuntime,
  sessionID: SessionID,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  if (input.background !== true) {
    const command = shellTargetOf(input)
    if (command.length > 0) {
      await trackShellCommand(runtime, sessionID, command, result)
    }
  }
}

async function trackShellCommand(
  runtime: GuardRuntime,
  sessionID: SessionID,
  command: string,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  const state = runtime.store.get(sessionID)
  runtime.store.pruneDeleted(state, runtime.baseDirectory)
  const lookup = await judgeShell(runtime, command)
  if (state.targets.size > 0) {
    await clearIfVerified(runtime, state.targets, command, result)
  }
  if (state.targets.size > 0 && lookup.ok && isInstallOrMoveHigh(lookup.judgement, runtime.config.thresholds)) {
    state.targets.add(pendingLabelOf(command))
  }
}

async function clearIfVerified(
  runtime: GuardRuntime,
  targets: Set<string>,
  command: string,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  const payload: DecisionPayload = { pending_files: [...targets], command, output_excerpt: extractResultText(result) }
  const verified = await runtime.judge(payload, QUESTION_CATALOG.verify)
  if (verified.ok && hasVerificationPassed(verificationJudgementOf(verified.answers), runtime.config.thresholds)) {
    targets.clear()
  }
}

async function trackExecute(
  runtime: GuardRuntime,
  sessionID: SessionID,
  input: Schema.Schema.Type<typeof TOOL_INPUT>,
  result: Schema.Schema.Type<typeof TOOL_RESULT>,
): Promise<void> {
  const state = runtime.store.get(sessionID)
  if (state.targets.size > 0) {
    const code = typeof input.code === "string" ? excerptMiddle(input.code, CODE_HEAD_LENGTH, CODE_TAIL_LENGTH) : ""
    if (code.length > 0) {
      await clearIfVerified(runtime, state.targets, code, result)
    }
  }
}
