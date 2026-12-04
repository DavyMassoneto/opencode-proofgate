import { type SessionState, type TextualObligation } from "./types"

export function isObligationProcessed(state: SessionState, obligation: TextualObligation): boolean {
  return state.settledAdmissions.has(obligation.id) || state.obligations.has(obligation.id)
}

export function hasSameAdmissionForRequest(
  obligations: ReadonlyMap<string, TextualObligation>,
  candidate: TextualObligation,
): boolean {
  for (const obligation of obligations.values()) {
    if (obligation.requestID === candidate.requestID && obligation.excerpt === candidate.excerpt) {
      return true
    }
  }
  return false
}
