import { describe, expect, it } from "vitest"
import { DEFAULT_THRESHOLDS } from "#proofgate/config"
import {
  hasRunningBackgroundJob,
  hasVerificationPassed,
  isDestructiveHigh,
  isFileRewriteHigh,
  resolveShellDecision,
  resolveShellUnavailable,
  resolveTurnEnd,
} from "#proofgate/policy"

const CLEAN = { rewriteFileContent: 0, modifiesRepoOrPackages: 0, destructive: 0, installsOrMoves: 0 }

describe("resolveShellDecision", () => {
  it("denies shell file writes for every agent", () => {
    const judgement = { ...CLEAN, rewriteFileContent: 0.99 }
    expect(resolveShellDecision({ judgement, readOnly: false, thresholds: DEFAULT_THRESHOLDS })).toEqual({
      kind: "deny",
      reason: "writeViaShell",
    })
  })

  it("denies mutations for read-only agents", () => {
    const judgement = { ...CLEAN, modifiesRepoOrPackages: 0.9 }
    expect(resolveShellDecision({ judgement, readOnly: true, thresholds: DEFAULT_THRESHOLDS })).toEqual({
      kind: "deny",
      reason: "readOnlyMutation",
    })
  })

  it("allows tests and inspections for read-only agents", () => {
    expect(resolveShellDecision({ judgement: CLEAN, readOnly: true, thresholds: DEFAULT_THRESHOLDS })).toEqual({
      kind: "allow",
      reason: "none",
    })
  })

  it("asks before destructive commands on normal agents", () => {
    const judgement = { ...CLEAN, destructive: 0.99 }
    expect(resolveShellDecision({ judgement, readOnly: false, thresholds: DEFAULT_THRESHOLDS })).toEqual({
      kind: "ask",
      reason: "destructive",
    })
  })

  it("stays out of the way for a clean command on a normal agent", () => {
    expect(resolveShellDecision({ judgement: CLEAN, readOnly: false, thresholds: DEFAULT_THRESHOLDS })).toEqual({
      kind: "unchanged",
      reason: "none",
    })
  })

  it("fails closed for read-only agents when the judge is unavailable", () => {
    expect(resolveShellUnavailable(true).kind).toBe("deny")
    expect(resolveShellUnavailable(false).kind).toBe("unchanged")
  })
})

describe("shell predicates", () => {
  it("compares against the configured thresholds", () => {
    const judgement = { ...CLEAN, rewriteFileContent: 0.8, destructive: 0.8 }
    expect(isFileRewriteHigh(judgement, DEFAULT_THRESHOLDS)).toBe(true)
    expect(isDestructiveHigh(judgement, DEFAULT_THRESHOLDS)).toBe(true)
  })
})

describe("hasVerificationPassed", () => {
  it("requires an exercised and successful run", () => {
    const thresholds = DEFAULT_THRESHOLDS
    expect(hasVerificationPassed({ exercisesChange: 0.95, verificationSucceeded: 0.95 }, thresholds)).toBe(true)
    expect(hasVerificationPassed({ exercisesChange: 0.95, verificationSucceeded: 0.1 }, thresholds)).toBe(false)
    expect(hasVerificationPassed({ exercisesChange: 0.1, verificationSucceeded: 0.95 }, thresholds)).toBe(false)
  })
})

describe("resolveTurnEnd", () => {
  const idle = { reportsUnverifiedWork: 0, blockedOnUser: 0, asksQuestion: 0, blockedOutsideScope: 0 }
  const base = { pendingCount: 0, gateCount: 0, maxContinuations: 2, subagent: false, thresholds: DEFAULT_THRESHOLDS }

  it("stops after the continuation limit", () => {
    expect(resolveTurnEnd({ ...base, judgement: idle, gateCount: 2 }).reason).toBe("limit")
  })

  it("continues when a verification debt is open", () => {
    expect(resolveTurnEnd({ ...base, judgement: idle, pendingCount: 1 })).toEqual({
      kind: "continue",
      reason: "pending",
    })
  })

  it("continues pending verification when the response asks a question", () => {
    const judgement = { ...idle, asksQuestion: 0.99 }
    expect(resolveTurnEnd({ ...base, judgement, pendingCount: 1 })).toEqual({
      kind: "continue",
      reason: "pending",
    })
  })

  it("stops when a question has no verification debt", () => {
    const judgement = { ...idle, asksQuestion: 0.99 }
    expect(resolveTurnEnd({ ...base, judgement }).kind).toBe("stop")
  })

  it("continues an owned local task when the response also asks a question", () => {
    const judgement = { ...idle, asksQuestion: 0.99, reportsUnverifiedWork: 0.95 }
    expect(resolveTurnEnd({ ...base, judgement })).toEqual({
      kind: "continue",
      reason: "unverified",
    })
  })

  it("continues when the message reports locally verifiable work", () => {
    const judgement = { ...idle, reportsUnverifiedWork: 0.95 }
    expect(resolveTurnEnd({ ...base, judgement }).reason).toBe("unverified")
  })

  it("stops when the work is blocked on the user", () => {
    const judgement = { ...idle, reportsUnverifiedWork: 0.95, blockedOnUser: 0.99 }
    expect(resolveTurnEnd({ ...base, judgement })).toEqual({ kind: "stop", reason: "blocked" })
  })

  it("lets a subagent report a blocker outside its scope", () => {
    const judgement = { ...idle, reportsUnverifiedWork: 0.95, blockedOutsideScope: 0.99 }
    expect(resolveTurnEnd({ ...base, judgement, subagent: true }).kind).toBe("stop")
  })

  it("stops a verified delivery", () => {
    expect(resolveTurnEnd({ ...base, judgement: idle })).toEqual({ kind: "stop", reason: "none" })
  })
})

describe("hasRunningBackgroundJob", () => {
  it("detects only jobs owned by the session", () => {
    const jobs = [
      { kind: "subagent", sessionID: "s1" },
      { kind: "shell", sessionID: "s2" },
    ]
    expect(hasRunningBackgroundJob(jobs, "s1")).toBe(true)
    expect(hasRunningBackgroundJob(jobs, "s3")).toBe(false)
  })
})
