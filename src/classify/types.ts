import { type Schema } from "effect"
import { type TAIL_MESSAGE } from "./schemas"

export type TailMessage = Schema.Schema.Type<typeof TAIL_MESSAGE>

export interface TailAnalysis {
  gateCount: number
  lastAgent: string
  assistantText: string
}

export interface ResultTextPart {
  type: string
  text?: string
}
