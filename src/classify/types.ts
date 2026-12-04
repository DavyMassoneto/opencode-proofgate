import { type Schema } from "effect"
import { type TAIL_MESSAGE, type TOOL_STRUCTURED_OUTPUT } from "./schemas"

export type TailMessage = Schema.Schema.Type<typeof TAIL_MESSAGE>

export type ToolStructuredOutput = Schema.Schema.Type<typeof TOOL_STRUCTURED_OUTPUT>

export interface ToolResultEvidence {
  text: string
  exitFailed: boolean
}

export interface TailAnalysis {
  gateCount: number
  lastAgent: string
  assistantText: string
  userText: string
  userMessageID?: string
  assistantMessageID?: string
}

export interface ResultTextPart {
  type: string
  text?: string
}
