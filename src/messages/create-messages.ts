import { type Language } from "#proofgate/config"
import {
  EN_TEXTS,
  PLACEHOLDER_ADMISSION,
  PLACEHOLDER_AGENT,
  PLACEHOLDER_COUNT,
  PLACEHOLDER_REQUEST,
  PLACEHOLDER_TARGETS,
  PT_BR_TEXTS,
} from "./constants"
import { type MessageTexts } from "./types"

export function createMessages(language: Language): MessageTexts {
  if (language === "pt-BR") {
    return PT_BR_TEXTS
  }
  return EN_TEXTS
}

export function withTargets(template: string, targets: string): string {
  return template.replace(PLACEHOLDER_TARGETS, targets)
}

export function withCount(template: string, count: number): string {
  return template.replace(PLACEHOLDER_COUNT, String(count))
}

export function withObligationData(template: string, request: string, admission: string): string {
  return template
    .replace(PLACEHOLDER_REQUEST, escapeData(request))
    .replace(PLACEHOLDER_ADMISSION, escapeData(admission))
}

function escapeData(text: string): string {
  return text.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\r", "\\r").replaceAll("\n", "\\n")
}

export function withAgent(template: string, agent: string): string {
  return template.replace(PLACEHOLDER_AGENT, agent)
}
