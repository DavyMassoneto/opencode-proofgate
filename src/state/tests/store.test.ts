import { describe, expect, it } from "vitest"
import { createStore, forgetTargets, rememberObligation, rememberTarget, targetDebtsOf } from "#proofgate/state"

const OBLIGATION = {
  id: "user-1:assistant-1",
  requestID: "user-1",
  messageID: "assistant-1",
  request: "add the tests",
  excerpt: "the tests were not run yet",
}

const SAME_TEXT_OTHER_REQUEST = {
  id: "user-2:assistant-2",
  requestID: "user-2",
  messageID: "assistant-2",
  request: "run the other check",
  excerpt: "the tests were not run yet",
}

describe("createStore", () => {
  it("creates one state per session", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    rememberObligation(state, OBLIGATION)
    expect(store.get("s1").targets.size).toBe(1)
    expect(store.get("s1").obligations.size).toBe(1)
    expect(store.get("s2").targets.size).toBe(0)
    expect(store.get("s2").obligations.size).toBe(0)
  })

  it("keeps a tracked path that no longer exists", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/deleted.ts")
    expect([...state.targets.keys()]).toEqual(["src/deleted.ts"])
  })

  it("keeps a shell label tracked", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "shell:npm install zod")
    expect([...state.targets.keys()]).toEqual(["shell:npm install zod"])
  })
})

describe("rememberObligation", () => {
  it("ignores the same admission repeated for the same request", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, OBLIGATION)
    rememberObligation(state, {
      id: "user-1:assistant-9",
      requestID: "user-1",
      messageID: "assistant-9",
      request: "add the tests",
      excerpt: OBLIGATION.excerpt,
    })
    expect(state.obligations.size).toBe(1)
    expect(state.settledAdmissions.has("user-1:assistant-9")).toBe(true)
  })

  it("does not reopen an admission marked as settled", () => {
    const store = createStore()
    const state = store.get("s1")
    state.settledAdmissions.add(OBLIGATION.id)
    rememberObligation(state, OBLIGATION)
    expect(state.obligations.size).toBe(0)
  })

  it("keeps the same admission for a different request", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, OBLIGATION)
    rememberObligation(state, SAME_TEXT_OTHER_REQUEST)
    expect(state.obligations.size).toBe(2)
  })

  it("does not overwrite an existing obligation with the same id", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, OBLIGATION)
    rememberObligation(state, {
      id: OBLIGATION.id,
      requestID: "user-9",
      messageID: "assistant-9",
      request: "another request",
      excerpt: "another excerpt",
    })
    expect([...state.obligations.values()]).toEqual([OBLIGATION])
  })

  it("keeps a distinct admission without replacing the first", () => {
    const store = createStore()
    const state = store.get("s1")
    const second = {
      id: "user-3:assistant-3",
      requestID: "user-3",
      messageID: "assistant-3",
      request: "check the docs",
      excerpt: "the docs example was not executed",
    }
    rememberObligation(state, OBLIGATION)
    rememberObligation(state, second)
    expect([...state.obligations.values()]).toEqual([OBLIGATION, second])
  })

  it("ignores an admission with an empty excerpt", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberObligation(state, {
      id: "user-4:assistant-4",
      requestID: "user-4",
      messageID: "assistant-4",
      request: "do it",
      excerpt: "",
    })
    expect(state.obligations.size).toBe(0)
  })
})

describe("forgetTargets", () => {
  it("removes only the evaluated targets", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    rememberTarget(state, "src/b.ts")
    const evaluated = targetDebtsOf(state).filter((debt) => debt.path === "src/a.ts")
    forgetTargets(state, evaluated)
    expect([...state.targets.keys()]).toEqual(["src/b.ts"])
  })

  it("keeps a path re-edited during the verification await", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    const evaluated = targetDebtsOf(state)
    rememberTarget(state, "src/a.ts")
    forgetTargets(state, evaluated)
    expect(state.targets.get("src/a.ts")).toBe(2)
  })

  it("keeps a target added during the verification await", () => {
    const store = createStore()
    const state = store.get("s1")
    rememberTarget(state, "src/a.ts")
    const evaluated = targetDebtsOf(state)
    rememberTarget(state, "src/b.ts")
    forgetTargets(state, evaluated)
    expect([...state.targets.keys()]).toEqual(["src/b.ts"])
  })
})
