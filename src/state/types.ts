export interface SessionState {
  targets: Set<string>
}

export interface GuardStateStore {
  get(sessionID: string): SessionState
  clear(sessionID: string): void
  pruneDeleted(state: SessionState, baseDirectory: string): void
}
