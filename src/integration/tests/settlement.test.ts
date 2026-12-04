import { describe, expect, it } from "vitest"
import { DEFAULT_THRESHOLDS } from "#proofgate/config"
import { settleObligation, settleTargets } from "#proofgate/integration"
import { createStore, debtSnapshotOf, rememberObligation, rememberTarget, targetDebtsOf } from "#proofgate/state"

const PASSED = { exercisesChange: 0.95, verificationSucceeded: 0.95 }

const FAILED = { exercisesChange: 0.95, verificationSucceeded: 0.1 }

const UNRELATED = { exercisesChange: 0.1, verificationSucceeded: 0.95 }

const FIRST = {
  id: "user-1:assistant-1",
  requestID: "user-1",
  messageID: "assistant-1",
  request: "run A",
  excerpt: "not run yet",
}

const SECOND = {
  id: "user-2:assistant-2",
  requestID: "user-2",
  messageID: "assistant-2",
  request: "run B",
  excerpt: "not run yet",
}

describe("settleTargets", () => {
  it("removes only the evaluated targets after a successful run", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    rememberTarget(state, "src/b.ts")
    const evaluated = targetDebtsOf(state).filter((debt) => debt.path === "src/a.ts")
    settleTargets(state, evaluated, PASSED, DEFAULT_THRESHOLDS)
    expect([...state.targets.keys()]).toEqual(["src/b.ts"])
  })

  it("keeps every target after a failed run", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    const evaluated = targetDebtsOf(state)
    settleTargets(state, evaluated, FAILED, DEFAULT_THRESHOLDS)
    expect([...state.targets.keys()]).toEqual(["src/a.ts"])
  })

  it("keeps targets when a successful run did not exercise them", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    const evaluated = targetDebtsOf(state)
    settleTargets(state, evaluated, UNRELATED, DEFAULT_THRESHOLDS)
    expect([...state.targets.keys()]).toEqual(["src/a.ts"])
  })

  it("keeps a target re-edited during the verification await", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    const snapshot = debtSnapshotOf(state)
    rememberTarget(state, "src/a.ts")
    settleTargets(state, snapshot.targets, PASSED, DEFAULT_THRESHOLDS)
    expect(state.targets.get("src/a.ts")).toBe(2)
  })

  it("leaves textual obligations open", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    rememberObligation(state, FIRST)
    const evaluated = targetDebtsOf(state)
    settleTargets(state, evaluated, PASSED, DEFAULT_THRESHOLDS)
    expect([...state.obligations.values()]).toEqual([FIRST])
  })
})

describe("settleObligation", () => {
  it("keeps another request with the same admission text", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, FIRST)
    rememberObligation(state, SECOND)
    settleObligation(state, FIRST.id, PASSED, DEFAULT_THRESHOLDS)
    expect([...state.obligations.values()]).toEqual([SECOND])
  })

  it("does not reopen the same admission id after it is settled", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, FIRST)
    settleObligation(state, FIRST.id, PASSED, DEFAULT_THRESHOLDS)
    rememberObligation(state, FIRST)
    expect(state.obligations.size).toBe(0)
  })

  it("opens a new admission with another message id after a settlement", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, FIRST)
    settleObligation(state, FIRST.id, PASSED, DEFAULT_THRESHOLDS)
    rememberObligation(state, SECOND)
    expect([...state.obligations.values()]).toEqual([SECOND])
  })

  it("keeps an admission added after the verification snapshot", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, FIRST)
    const snapshot = debtSnapshotOf(state)
    rememberObligation(state, SECOND)
    for (const obligation of snapshot.obligations) {
      settleObligation(state, obligation.id, PASSED, DEFAULT_THRESHOLDS)
    }
    expect([...state.obligations.values()]).toEqual([SECOND])
  })

  it("keeps the obligation after a failed run", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, FIRST)
    settleObligation(state, FIRST.id, FAILED, DEFAULT_THRESHOLDS)
    expect([...state.obligations.values()]).toEqual([FIRST])
  })

  it("leaves file targets open", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    rememberObligation(state, FIRST)
    settleObligation(state, FIRST.id, PASSED, DEFAULT_THRESHOLDS)
    expect([...state.targets.keys()]).toEqual(["src/a.ts"])
  })
})
