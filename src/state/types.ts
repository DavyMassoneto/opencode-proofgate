export interface TextualObligation {
  id: string
  requestID: string
  messageID: string
  request: string
  excerpt: string
}

export interface TargetDebt {
  path: string
  revision: number
}

export interface DebtSnapshot {
  targets: ReadonlyArray<TargetDebt>
  obligations: ReadonlyArray<TextualObligation>
}

export interface SessionState {
  targets: Map<string, number>
  nextRevision: number
  obligations: Map<string, TextualObligation>
  settledAdmissions: Set<string>
}

export interface GuardStateStore {
  get(sessionID: string): SessionState
}
