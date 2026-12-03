import { type TailAnalysis, type TailMessage } from "./types"

export function analyzeTailMessages(messages: ReadonlyArray<TailMessage>, gateTag: string): TailAnalysis {
  const lastUserIndex = lastUserIndexOf(messages)
  const slice = messages.slice(lastUserIndex + 1)
  const gateCount = gateCountOf(slice, gateTag)
  const boundary = lastSyntheticIndexOf(slice)
  const recent = slice.slice(boundary + 1)
  return {
    gateCount,
    lastAgent: lastAgentOf(recent),
    assistantText: assistantTextOf(recent),
  }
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

function lastSyntheticIndexOf(messages: ReadonlyArray<TailMessage>): number {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message && message.type === "synthetic") {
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

function assistantTextOf(messages: ReadonlyArray<TailMessage>): string {
  const texts: Array<string> = []
  for (const message of messages) {
    if (message.type === "assistant") {
      appendParts(message, texts)
    }
  }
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
