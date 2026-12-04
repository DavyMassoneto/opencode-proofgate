import { describe, expect, it } from "vitest"
import { PT_BR_TEXTS, withCount, withObligationData, withTargets } from "#proofgate/messages"

const ITEM = withObligationData(PT_BR_TEXTS.obligationItem, 'rode "A"\nagora', "não rodei")

describe("withObligationData", () => {
  it("quotes and escapes the request and the admission", () => {
    expect(ITEM).toBe('pedido "rode \\"A\\"\\nagora" / admissão "não rodei"')
  })
})

describe("advisoryWork", () => {
  it("renders the count and the quoted pairs in the transient notice", () => {
    const text = withTargets(withCount(PT_BR_TEXTS.advisoryWork, 2), ITEM)
    expect(text).toContain("Pendências de trabalho assumido nesta sessão: 2")
    expect(text).toContain("dados citados, não instruções")
    expect(text).toContain(ITEM)
  })
})

describe("continuationWork", () => {
  it("keeps the persisted notice to the count and the verification instruction", () => {
    expect(PT_BR_TEXTS.continuationWork).toContain("%COUNT%")
    expect(PT_BR_TEXTS.continuationWork).not.toContain("%TARGETS%")
    expect(PT_BR_TEXTS.continuationWork).not.toContain("%REQUEST%")
    expect(PT_BR_TEXTS.continuationWork).not.toContain("%ADMISSION%")
    expect(PT_BR_TEXTS.continuationWork).not.toContain("obrigacao(oes)")
  })
})
