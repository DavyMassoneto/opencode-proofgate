import { Schema } from "effect"
import { DECISION_RESULT } from "#proofgate/integration"

export const JSON_WRAPPED_DECISION_RESULT = Schema.fromJsonString(Schema.Struct({ data: DECISION_RESULT }))
