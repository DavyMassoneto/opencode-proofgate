import { type Schema } from "effect"
import {
  CODE_HEAD_LENGTH,
  CODE_TAIL_LENGTH,
  EXCERPT_HEAD_LENGTH,
  EXCERPT_TAIL_LENGTH,
  PATCH_FILE_PATTERN,
  SHELL_PREFIX,
  SUMMARY_HEAD_LENGTH,
  SUMMARY_TAIL_LENGTH,
} from "./constants"
import { excerptMiddle } from "./excerpt"
import {
  type EDIT_INPUT,
  type EXECUTE_INPUT,
  type RESULT_TEXT_PART,
  type SHELL_INPUT,
  type TOOL_RESULT,
} from "./schemas"

export function extractEditedPaths(tool: string, input: Schema.Schema.Type<typeof EDIT_INPUT>): ReadonlyArray<string> {
  if (tool === "edit" || tool === "write") {
    const target = targetOf(input)
    if (target.length > 0) {
      return [target]
    }
    return []
  }
  if (tool === "patch" && typeof input.patchText === "string") {
    return patchTargetsOf(input.patchText)
  }
  return []
}

function targetOf(input: Schema.Schema.Type<typeof EDIT_INPUT>): string {
  if (typeof input.path === "string" && input.path.trim().length > 0) {
    return input.path.trim()
  }
  if (typeof input.filePath === "string" && input.filePath.trim().length > 0) {
    return input.filePath.trim()
  }
  return ""
}

function patchTargetsOf(patchText: string): ReadonlyArray<string> {
  const matches = patchText.matchAll(PATCH_FILE_PATTERN)
  const targets: Array<string> = []
  for (const match of matches) {
    const target = match[1]
    if (typeof target === "string" && target.trim().length > 0) {
      targets.push(target.trim())
    }
  }
  return targets
}

export function extractEditSummary(tool: string, input: Schema.Schema.Type<typeof EDIT_INPUT>): string {
  if (tool === "edit" && typeof input.newString === "string") {
    return excerptMiddle(input.newString, SUMMARY_HEAD_LENGTH, SUMMARY_TAIL_LENGTH)
  }
  if (tool === "write" && typeof input.content === "string") {
    return excerptMiddle(input.content, SUMMARY_HEAD_LENGTH, SUMMARY_TAIL_LENGTH)
  }
  if (tool === "patch" && typeof input.patchText === "string") {
    return excerptMiddle(input.patchText, SUMMARY_HEAD_LENGTH, SUMMARY_TAIL_LENGTH)
  }
  return ""
}

export function extractResultText(result: Schema.Schema.Type<typeof TOOL_RESULT>): string {
  if (typeof result.content === "string") {
    return excerptMiddle(result.content, EXCERPT_HEAD_LENGTH, EXCERPT_TAIL_LENGTH)
  }
  if (Array.isArray(result.content)) {
    return excerptOfParts(result.content)
  }
  if (typeof result.output === "string") {
    return excerptMiddle(result.output, EXCERPT_HEAD_LENGTH, EXCERPT_TAIL_LENGTH)
  }
  return ""
}

function excerptOfParts(parts: ReadonlyArray<Schema.Schema.Type<typeof RESULT_TEXT_PART>>): string {
  const joined = joinParts(parts)
  if (joined.length === 0) {
    return ""
  }
  return excerptMiddle(joined, EXCERPT_HEAD_LENGTH, EXCERPT_TAIL_LENGTH)
}

function joinParts(parts: ReadonlyArray<Schema.Schema.Type<typeof RESULT_TEXT_PART>>): string {
  const texts: Array<string> = []
  for (const part of parts) {
    if (typeof part.text === "string" && part.text.length > 0) {
      texts.push(part.text)
    }
  }
  return texts.join("\n")
}

export function shellTargetOf(input: Schema.Schema.Type<typeof SHELL_INPUT>): string {
  if (typeof input.command === "string") {
    return input.command.trim()
  }
  return ""
}

export function codeOf(input: Schema.Schema.Type<typeof EXECUTE_INPUT>): string {
  if (typeof input.code === "string") {
    return excerptMiddle(input.code, CODE_HEAD_LENGTH, CODE_TAIL_LENGTH)
  }
  return ""
}

export function pendingLabelOf(target: string): string {
  return `${SHELL_PREFIX}${target}`
}
