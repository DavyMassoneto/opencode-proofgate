import { type GuardConfig } from "#proofgate/config"
import { type GuardHost } from "./types"

export async function isSubagent(host: GuardHost, agentID: string): Promise<boolean> {
  if (agentID.length === 0) {
    return false
  }
  try {
    const response = await host.agent.list()
    const match = response.data.find((agent) => agent.id === agentID)
    if (match) {
      return match.mode === "subagent"
    }
    return false
  } catch {
    return false
  }
}

export function isReadOnlyAgent(config: GuardConfig, agent?: string): boolean {
  if (typeof agent !== "string") {
    return false
  }
  return config.readOnlyAgents.has(agent)
}
