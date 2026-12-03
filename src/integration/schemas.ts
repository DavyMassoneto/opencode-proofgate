import { Schema } from "effect"

export const DECISION_ANSWER = Schema.Struct({
  type: Schema.String,
  name: Schema.String,
  probability: Schema.Number,
})

export const DECISION_RESULT = Schema.Struct({
  answers: Schema.Array(DECISION_ANSWER),
})

export const DECISIONS_RESPONSE = Schema.Struct({
  answers: Schema.optional(Schema.Array(DECISION_ANSWER)),
  data: Schema.optional(DECISION_RESULT),
})

export const TOOL_INPUT = Schema.Struct({
  path: Schema.optional(Schema.String),
  filePath: Schema.optional(Schema.String),
  patchText: Schema.optional(Schema.String),
  newString: Schema.optional(Schema.String),
  content: Schema.optional(Schema.String),
  command: Schema.optional(Schema.String),
  background: Schema.optional(Schema.Boolean),
  code: Schema.optional(Schema.String),
})
