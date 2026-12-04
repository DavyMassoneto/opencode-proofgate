import { type IdleJudgement, resolveTurnEnd, TURN_STOP, type TurnEndDecision } from "#proofgate/policy"
import { type TurnEndGateInput } from "./types"

export function resolveTurnEndGate(input: TurnEndGateInput): TurnEndDecision {
  if (input.paused) {
    return { kind: TURN_STOP, reason: "none" }
  }
  return resolveTurnEnd({
    judgement: suppressSettledAdmission(input.judgement, input.admissionSettled),
    pendingCount: input.pendingCount,
    gateCount: input.gateCount,
    maxContinuations: input.maxContinuations,
    subagent: input.subagent,
    thresholds: input.thresholds,
  })
}

function suppressSettledAdmission(judgement: IdleJudgement, settled: boolean): IdleJudgement {
  if (!settled) {
    return judgement
  }
  return { ...judgement, reportsUnverifiedWork: 0 }
}
