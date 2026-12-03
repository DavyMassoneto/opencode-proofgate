import { existsSync } from "node:fs"
import { isAbsolute, resolve } from "node:path"
import { SHELL_PREFIX } from "#proofgate/classify"
import { type SessionState } from "./types"

export function pruneDeleted(state: SessionState, baseDirectory: string): void {
  for (const target of [...state.targets]) {
    if (!target.startsWith(SHELL_PREFIX)) {
      const full = isAbsolute(target) ? target : resolve(baseDirectory, target)
      if (!existsSync(full)) {
        state.targets.delete(target)
      }
    }
  }
}
