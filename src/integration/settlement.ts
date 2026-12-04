import { type Thresholds } from "#proofgate/config"
import { hasVerificationPassed, type VerificationJudgement } from "#proofgate/policy"
import { forgetTargets, type SessionState, type TargetDebt } from "#proofgate/state"

export function settleTargets(
  state: SessionState,
  targets: ReadonlyArray<TargetDebt>,
  judgement: VerificationJudgement,
  thresholds: Thresholds,
): void {
  if (hasVerificationPassed(judgement, thresholds)) {
    forgetTargets(state, targets)
  }
}

export function settleObligation(
  state: SessionState,
  id: string,
  judgement: VerificationJudgement,
  thresholds: Thresholds,
): void {
  if (hasVerificationPassed(judgement, thresholds)) {
    state.obligations.delete(id)
    state.settledAdmissions.add(id)
  }
}
