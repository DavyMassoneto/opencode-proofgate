import { TRUNCATION_MARKER, TRUNCATION_MINIMUM } from "./constants"

export function excerptMiddle(text: string, headLength: number, tailLength: number): string {
  const trimmed = text.trim()
  if (trimmed.length <= headLength + tailLength + TRUNCATION_MINIMUM) {
    return trimmed
  }
  const head = trimmed.slice(0, headLength)
  const tail = trimmed.slice(trimmed.length - tailLength)
  return `${head}${TRUNCATION_MARKER}${tail}`
}
