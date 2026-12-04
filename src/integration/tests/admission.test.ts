import { describe, expect, it } from "vitest"
import { DEFAULT_THRESHOLDS } from "#proofgate/config"
import { resolveTurnEndGate, settleObligation } from "#proofgate/integration"
import { type IdleJudgement, isUnverifiedStop } from "#proofgate/policy"
import { createStore, rememberObligation, rememberTarget } from "#proofgate/state"

const UNVERIFIED = { reportsUnverifiedWork: 0.95, blockedOnUser: 0, asksQuestion: 0, blockedOutsideScope: 0 }

const QUESTION_ONLY = { reportsUnverifiedWork: 0.1, blockedOnUser: 0, asksQuestion: 0.99, blockedOutsideScope: 0 }

const VERIFIED = { reportsUnverifiedWork: 0.1, blockedOnUser: 0, asksQuestion: 0, blockedOutsideScope: 0 }

const BLOCKED = { reportsUnverifiedWork: 0.95, blockedOnUser: 0.99, asksQuestion: 0, blockedOutsideScope: 0 }

const PASSED = { exercisesChange: 0.95, verificationSucceeded: 0.95 }

const ADMISSION = {
  id: "user-1:assistant-1",
  requestID: "user-1",
  messageID: "assistant-1",
  request: "run A",
  excerpt: "not run yet",
}

const BASE = { subagent: false, thresholds: DEFAULT_THRESHOLDS, gateCount: 0, maxContinuations: 2, paused: false }

function decisionOf(judgement: IdleJudgement, pendingCount: number, admissionSettled: boolean) {
  return resolveTurnEndGate({ ...BASE, judgement, pendingCount, admissionSettled })
}

function pausedDecisionOf(judgement: IdleJudgement, pendingCount: number) {
  return resolveTurnEndGate({ ...BASE, paused: true, judgement, pendingCount, admissionSettled: false })
}

describe("resolveTurnEndGate", () => {
  it("continues a new admission with no files", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, ADMISSION)
    expect(decisionOf(UNVERIFIED, state.obligations.size, false).kind).toBe("continue")
  })

  it("does not inject again for an already settled admission", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, ADMISSION)
    settleObligation(state, ADMISSION.id, PASSED, DEFAULT_THRESHOLDS)
    expect(decisionOf(UNVERIFIED, state.obligations.size, state.settledAdmissions.has(ADMISSION.id)).kind).toBe("stop")
  })

  it("still continues another open debt when the seen admission is settled", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    expect(decisionOf(UNVERIFIED, state.targets.size, true).kind).toBe("continue")
  })

  it("registers an admission but does not force continuation while temporarily blocked", () => {
    const store = createStore()
    const state = store.get("s1")
    expect(isUnverifiedStop(BLOCKED, DEFAULT_THRESHOLDS)).toBe(true)
    rememberObligation(state, ADMISSION)
    expect(state.obligations.size).toBe(1)
    expect(decisionOf(BLOCKED, state.obligations.size, false).reason).toBe("blocked")
  })

  it("continues the pending admission after the temporary block is gone", () => {
    expect(decisionOf({ ...UNVERIFIED, asksQuestion: 0.99 }, 1, false).kind).toBe("continue")
  })

  it("does not create debt from a question alone", () => {
    expect(decisionOf(QUESTION_ONLY, 0, false).kind).toBe("stop")
  })

  it("does not continue a verified response", () => {
    expect(decisionOf(VERIFIED, 0, false).kind).toBe("stop")
  })

  it("does not emit while paused by background work", () => {
    expect(pausedDecisionOf(UNVERIFIED, 1).kind).toBe("stop")
  })
})
