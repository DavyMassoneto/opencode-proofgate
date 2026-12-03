import { type Plugin } from "@opencode/plugin"
import { resolveConfig } from "#proofgate/config"
import { createJudge, type GuardRuntime, registerHooks } from "#proofgate/integration"
import { createMessages } from "#proofgate/messages"
import { type ShellJudgement } from "#proofgate/policy"
import { createStore } from "#proofgate/state"
import { PLUGIN_ID } from "./constants"

export function compose(host: Plugin.Context): void {
  const config = resolveConfig(host.options)
  const runtime: GuardRuntime = {
    config,
    messages: createMessages(config.language),
    store: createStore(),
    judge: createJudge(host, config),
    baseDirectory: host.location.directory,
    shellCache: new Map<string, ShellJudgement>(),
  }
  registerHooks(host, runtime)
}

export { PLUGIN_ID }
