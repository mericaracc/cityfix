import type { ReportText } from '../types'
import { hasOffensiveWords } from '../profanity'

export type ReportField = {
  name: keyof ReportText
  label: string
  min: number
  max: number
  minWords: number
  multiline?: boolean
}

// Counters, error messages and the submit check share the same limits.
export const reportFields: ReportField[] = [
  { name: 'title', label: 'Title', min: 5, max: 80, minWords: 1 },
  { name: 'description', label: 'Description', min: 10, max: 1000, minWords: 3, multiline: true },
]

function invalidLength(value: string, { min, max }: ReportField) {
  const length = value.trim().length
  return length < min || length > max
}

// Keep in sync with the server.
function meaningfulTextError(text: string, { minWords }: ReportField) {
  const words = text.match(/\p{L}{2,}/gu) ?? []
  const letters = text.match(/\p{L}/gu) ?? []
  const nonSpace = text.match(/\S/gu) ?? []
  if (words.length < minWords || letters.length * 2 < nonSpace.length || /(.)\1{5,}/su.test(text)) {
    return minWords === 1
      ? 'Use words in the title, not only numbers or symbols'
      : 'Describe the problem in words (at least 3 words)'
  }
  return ''
}

export function reportFieldError(value: string, field: ReportField) {
  if (invalidLength(value, field)) return '{label} must be {min}–{max} characters.'
  return meaningfulTextError(value.trim(), field) ||
    (hasOffensiveWords(value) ? 'Please remove offensive words from the report' : '')
}
