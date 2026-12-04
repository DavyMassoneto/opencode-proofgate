import { USER_REQUEST_SEPARATOR } from "./constants"
import { type TailAnalysis, type TailMessage } from "./types"

export function analyzeTailMessages(messages: ReadonlyArray<TailMessage>, gateTag: string): TailAnalysis {
  const lastUserIndex = lastUserIndexOf(messages)
  const slice = messages.slice(lastUserIndex + 1)
  const boundary = lastGateIndexOf(slice, gateTag)
  const recent = slice.slice(boundary + 1)
  const analysis: TailAnalysis = {
    gateCount: gateCountOf(slice, gateTag),
    lastAgent: lastAgentOf(recent),
    assistantText: "",
    userText: "",
  }
  applyUserRequests(analysis, messages, lastUserIndex)
  applyAssistantResponse(analysis, recent)
  return analysis
}

function lastUserIndexOf(messages: ReadonlyArray<TailMessage>): number {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message && message.type === "user") {
      return index
    }
  }
  return -1
}

function gateCountOf(messages: ReadonlyArray<TailMessage>, gateTag: string): number {
  let count = 0
  for (const message of messages) {
    if (message.type === "synthetic" && typeof message.text === "string" && message.text.startsWith(gateTag)) {
      count += 1
    }
  }
  return count
}

function lastGateIndexOf(messages: ReadonlyArray<TailMessage>, gateTag: string): number {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (
      message &&
      message.type === "synthetic" &&
      typeof message.text === "string" &&
      message.text.startsWith(gateTag)
    ) {
      return index
    }
  }
  return -1
}

function lastAgentOf(messages: ReadonlyArray<TailMessage>): string {
  let agent = ""
  for (const message of messages) {
    if (message.type === "assistant" && typeof message.agent === "string" && message.agent.length > 0) {
      agent = message.agent
    }
  }
  return agent
}

function applyUserRequests(analysis: TailAnalysis, messages: ReadonlyArray<TailMessage>, lastUserIndex: number): void {
  const reversed = messages.slice(0, lastUserIndex + 1).reverse()
  analysis.userText = requestsUntilAnswer(reversed).reverse().join(USER_REQUEST_SEPARATOR)
  applyUserMessageID(analysis, messages)
}

function requestsUntilAnswer(messages: ReadonlyArray<TailMessage>): Array<string> {
  const requests: Array<string> = []
  for (const message of messages) {
    if (message.type === "assistant" && assistantTextOf(message).length > 0) {
      break
    }
    if (message.type === "user" && typeof message.text === "string" && message.text.length > 0) {
      requests.push(message.text)
    }
  }
  return requests
}

function applyUserMessageID(analysis: TailAnalysis, messages: ReadonlyArray<TailMessage>): void {
  for (const message of messages) {
    if (message.type !== "user") {
      continue
    }
    if (typeof message.id === "string" && message.id.length > 0) {
      analysis.userMessageID = message.id
    } else {
      delete analysis.userMessageID
    }
  }
}

function applyAssistantResponse(analysis: TailAnalysis, messages: ReadonlyArray<TailMessage>): void {
  for (const message of messages) {
    if (message.type !== "assistant") {
      continue
    }
    const text = assistantTextOf(message)
    if (text.length === 0) {
      continue
    }
    analysis.assistantText = text
    if (typeof message.id === "string" && message.id.length > 0) {
      analysis.assistantMessageID = message.id
    } else {
      delete analysis.assistantMessageID
    }
  }
}

function assistantTextOf(message: TailMessage): string {
  const texts: Array<string> = []
  appendParts(message, texts)
  return texts.join("\n\n").trim()
}

function appendParts(message: TailMessage, texts: Array<string>): void {
  if (Array.isArray(message.content)) {
    for (const part of message.content) {
      if (part.type === "text" && typeof part.text === "string" && part.text.trim().length > 0) {
        texts.push(part.text.trim())
      }
    }
  }
}
