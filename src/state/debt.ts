import { hasSameAdmissionForRequest, isObligationProcessed } from "./predicates"
import { type DebtSnapshot, type SessionState, type TargetDebt, type TextualObligation } from "./types"

export function rememberObligation(state: SessionState, obligation: TextualObligation): void {
  if (obligation.excerpt.length > 0 && !isObligationProcessed(state, obligation)) {
    if (hasSameAdmissionForRequest(state.obligations, obligation)) {
      state.settledAdmissions.add(obligation.id)
    } else {
      state.obligations.set(obligation.id, obligation)
    }
  }
}

export function rememberTarget(state: SessionState, target: string): void {
  state.nextRevision += 1
  state.targets.set(target, state.nextRevision)
}

export function targetDebtsOf(state: SessionState): ReadonlyArray<TargetDebt> {
  const debts: Array<TargetDebt> = []
  for (const [path, revision] of state.targets) {
    debts.push({ path, revision })
  }
  return debts
}

export function debtSnapshotOf(state: SessionState): DebtSnapshot {
  return { targets: targetDebtsOf(state), obligations: [...state.obligations.values()] }
}

export function forgetTargets(state: SessionState, targets: ReadonlyArray<TargetDebt>): void {
  for (const target of targets) {
    if (state.targets.get(target.path) === target.revision) {
      state.targets.delete(target.path)
    }
  }
}
