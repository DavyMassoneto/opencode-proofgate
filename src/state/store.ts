import { pruneDeleted } from "./prune-deleted"
import { type GuardStateStore, type SessionState } from "./types"

export function createStore(): GuardStateStore {
  const sessions = new Map<string, SessionState>()
  return {
    get: (sessionID: string) => stateOf(sessions, sessionID),
    clear: (sessionID: string) => clearSession(sessions, sessionID),
    pruneDeleted: (state: SessionState, baseDirectory: string) => pruneDeleted(state, baseDirectory),
  }
}

function stateOf(sessions: Map<string, SessionState>, sessionID: string): SessionState {
  const existing = sessions.get(sessionID)
  if (existing) {
    return existing
  }
  const created: SessionState = { targets: new Set<string>() }
  sessions.set(sessionID, created)
  return created
}

function clearSession(sessions: Map<string, SessionState>, sessionID: string): void {
  const state = sessions.get(sessionID)
  if (state) {
    state.targets.clear()
  }
}
