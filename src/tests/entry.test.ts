import { expect, it } from "vitest"
import plugin from "../entry"

it("exports the plugin definition", () => {
  expect(plugin.id).toBe("proofgate")
  expect(typeof plugin.setup).toBe("function")
})
