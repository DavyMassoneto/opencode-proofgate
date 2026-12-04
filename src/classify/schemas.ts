import { Schema } from "effect"

export const TAIL_TEXT_PART = Schema.Struct({
  type: Schema.String,
  text: Schema.optional(Schema.String),
})

export const TAIL_MESSAGE = Schema.Struct({
  type: Schema.String,
  id: Schema.optional(Schema.String),
  text: Schema.optional(Schema.String),
  agent: Schema.optional(Schema.String),
  content: Schema.optional(Schema.Array(TAIL_TEXT_PART)),
})

export const TAIL_MESSAGES = Schema.Array(TAIL_MESSAGE)

export const RESULT_TEXT_PART = Schema.Struct({
  type: Schema.String,
  text: Schema.optional(Schema.String),
})

export const TOOL_STRUCTURED_OUTPUT = Schema.Struct({
  exitCode: Schema.optional(Schema.Number),
  output: Schema.optional(Schema.String),
})

export const TOOL_RESULT = Schema.Struct({
  content: Schema.optional(Schema.Union([Schema.String, Schema.Array(RESULT_TEXT_PART)])),
  output: Schema.optional(Schema.Json),
})

export const EDIT_INPUT = Schema.Struct({
  path: Schema.optional(Schema.String),
  filePath: Schema.optional(Schema.String),
  patchText: Schema.optional(Schema.String),
  newString: Schema.optional(Schema.String),
  content: Schema.optional(Schema.String),
})

export const SHELL_INPUT = Schema.Struct({
  command: Schema.optional(Schema.String),
  background: Schema.optional(Schema.Boolean),
})

export const EXECUTE_INPUT = Schema.Struct({
  code: Schema.optional(Schema.String),
})
