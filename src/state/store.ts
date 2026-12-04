import { type GuardStateStore, type SessionState, type TextualObligation } from "./types"

export function createStore(): GuardStateStore {
  const sessions = new Map<string, SessionState>()
  return {
    get: (sessionID: string) => stateOf(sessions, sessionID),
  }
}

function stateOf(sessions: Map<string, SessionState>, sessionID: string): SessionState {
  const existing = sessions.get(sessionID)
  if (existing) {
    return existing
  }
  const created: SessionState = {
    targets: new Map<string, number>(),
    nextRevision: 0,
    obligations: new Map<string, TextualObligation>(),
    settledAdmissions: new Set<string>(),
  }
  sessions.set(sessionID, created)
  return created
}
