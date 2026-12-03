export function isIntegerInRange(value: number, minimum: number, maximum: number): boolean {
  if (!Number.isSafeInteger(value)) {
    return false
  }
  return value >= minimum && value <= maximum
}
