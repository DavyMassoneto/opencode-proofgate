import { registerPermissionHook } from "./permission-hook"
import { registerSessionHooks } from "./session-hooks"
import { registerToolHook } from "./tool-hook"
import { type GuardHost, type GuardRuntime } from "./types"

export function registerHooks(host: GuardHost, runtime: GuardRuntime): void {
  registerPermissionHook(host, runtime)
  registerToolHook(host, runtime)
  registerSessionHooks(host, runtime)
}
