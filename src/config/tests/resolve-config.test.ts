import { describe, expect, it } from "vitest"
import { DEFAULT_THRESHOLDS, resolveConfig } from "#proofgate/config"

describe("resolveConfig", () => {
  it("returns the documented defaults", () => {
    const config = resolveConfig({})
    expect(config.model).toEqual({ providerID: "typesafe", id: "jev-latest" })
    expect(config.language).toBe("pt-BR")
    expect(config.readOnlyAgents.has("plan")).toBe(true)
    expect(config.readOnlyAgents.has("build")).toBe(false)
    expect(config.thresholds).toEqual(DEFAULT_THRESHOLDS)
    expect(config.maxGateContinuations).toBe(2)
    expect(config.decisionTimeoutMs).toBe(6000)
    expect(config.shellCacheSize).toBe(256)
  })

  it("keeps valid overrides", () => {
    const config = resolveConfig({
      model: { providerID: "opencode", id: "jev-1.13-free" },
      language: "en",
      readOnlyAgents: ["plan", "auditor"],
      thresholds: { rewriteFileContent: 0.9, unverifiedStop: 0 },
      maxGateContinuations: 4,
      decisionTimeoutMs: 9000,
      shellCacheSize: 32,
    })
    expect(config.model).toEqual({ providerID: "opencode", id: "jev-1.13-free" })
    expect(config.language).toBe("en")
    expect([...config.readOnlyAgents]).toEqual(["plan", "auditor"])
    expect(config.thresholds.rewriteFileContent).toBe(0.9)
    expect(config.thresholds.unverifiedStop).toBe(0)
    expect(config.thresholds.destructive).toBe(DEFAULT_THRESHOLDS.destructive)
    expect(config.maxGateContinuations).toBe(4)
    expect(config.decisionTimeoutMs).toBe(9000)
    expect(config.shellCacheSize).toBe(32)
  })

  it("falls back on invalid values instead of failing", () => {
    const config = resolveConfig({
      model: { providerID: "", id: 42 },
      language: "de",
      readOnlyAgents: "plan",
      thresholds: { rewriteFileContent: 1.5, mutatesForReadOnly: -1, destructive: "high" },
      maxGateContinuations: 99,
      decisionTimeoutMs: 10,
      shellCacheSize: 1,
    })
    expect(config.model).toEqual({ providerID: "typesafe", id: "jev-latest" })
    expect(config.language).toBe("pt-BR")
    expect(config.readOnlyAgents.has("plan")).toBe(true)
    expect(config.thresholds.rewriteFileContent).toBe(DEFAULT_THRESHOLDS.rewriteFileContent)
    expect(config.thresholds.mutatesForReadOnly).toBe(DEFAULT_THRESHOLDS.mutatesForReadOnly)
    expect(config.thresholds.destructive).toBe(DEFAULT_THRESHOLDS.destructive)
    expect(config.maxGateContinuations).toBe(2)
    expect(config.decisionTimeoutMs).toBe(6000)
    expect(config.shellCacheSize).toBe(256)
  })
})
