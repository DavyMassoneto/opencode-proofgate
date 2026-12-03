import { QUESTION_CATALOG } from "#proofgate/questions"
import { EMPTY_SHELL_JUDGEMENT } from "./constants"
import { shellJudgementOf } from "./judgement"
import { type GuardRuntime, type ShellLookup } from "./types"

export async function judgeShell(runtime: GuardRuntime, command: string): Promise<ShellLookup> {
  const cached = runtime.shellCache.get(command)
  if (cached) {
    return { ok: true, judgement: cached }
  }
  const result = await runtime.judge({ command }, QUESTION_CATALOG.shell)
  if (!result.ok) {
    return { ok: false, judgement: EMPTY_SHELL_JUDGEMENT }
  }
  const judgement = shellJudgementOf(result.answers)
  runtime.shellCache.set(command, judgement)
  trimCache(runtime)
  return { ok: true, judgement }
}

function trimCache(runtime: GuardRuntime): void {
  if (runtime.shellCache.size > runtime.config.shellCacheSize) {
    const oldest = runtime.shellCache.keys().next().value
    if (typeof oldest === "string") {
      runtime.shellCache.delete(oldest)
    }
  }
}
