import { Schema } from "effect"
import { DECISIONS_RESPONSE } from "#proofgate/integration"
import { MAX_PROBABILITY, MIN_PROBABILITY } from "./constants"

export const VERIFICATION_PROBABILITY = Schema.Finite.check(
  Schema.isBetween({ minimum: MIN_PROBABILITY, maximum: MAX_PROBABILITY }),
)

export const VERIFICATION_DECISIONS_RESPONSE = Schema.fromJsonString(DECISIONS_RESPONSE)
