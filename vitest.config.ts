import { defineConfig } from "vitest/config"

export default defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  test: {
    include: [mode === "calibration" ? "src/**/tests/**/*.calibration.ts" : "src/**/tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 60_000,
  },
}))
