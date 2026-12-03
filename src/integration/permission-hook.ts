import { withAgent } from "#proofgate/messages"
import { resolveShellDecision, resolveShellUnavailable, type ShellDecision } from "#proofgate/policy"
import { ignoreFailure } from "./failure"
import { isReadOnlyAgent } from "./predicates"
import { judgeShell } from "./shell-judge"
import { type GuardHost, type GuardRuntime, type ShellLookup } from "./types"

export function registerPermissionHook(host: GuardHost, runtime: GuardRuntime): void {
  host.permission
    .hook("evaluate", async (event) => {
      if (event.action === "shell") {
        const command = event.resources.join(" ").trim()
        if (command.length > 0) {
          await evaluateShellCommand(runtime, event, command)
        }
      }
    })
    .catch(ignoreFailure)
}

async function evaluateShellCommand(
  runtime: GuardRuntime,
  event: Parameters<Parameters<GuardHost["permission"]["hook"]>[1]>[0],
  command: string,
): Promise<void> {
  const readOnly = isReadOnlyAgent(runtime.config, event.agent)
  const lookup = await judgeShell(runtime, command)
  const decision = decisionOf(runtime, lookup, readOnly)
  if (decision.kind === "deny") {
    event.effect = "deny"
    event.message = denyMessage(runtime, decision, event.agent)
  } else if (decision.kind === "ask") {
    event.effect = "ask"
    event.message = runtime.messages.askDestructive
  } else if (decision.kind === "allow") {
    event.effect = "allow"
  }
}

function decisionOf(runtime: GuardRuntime, lookup: ShellLookup, readOnly: boolean): ShellDecision {
  if (lookup.ok) {
    return resolveShellDecision({ judgement: lookup.judgement, readOnly, thresholds: runtime.config.thresholds })
  }
  return resolveShellUnavailable(readOnly)
}

function denyMessage(runtime: GuardRuntime, decision: ShellDecision, agent?: string): string {
  if (decision.reason === "writeViaShell") {
    return runtime.messages.blockWriteViaShell
  }
  const name = typeof agent === "string" ? agent : ""
  if (decision.reason === "readOnlyMutation") {
    return withAgent(runtime.messages.blockReadOnlyAgent, name)
  }
  return withAgent(runtime.messages.judgeUnavailable, name)
}
