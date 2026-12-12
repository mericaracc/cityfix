import type { Translate } from './useLanguage'

export const suggestions = {
  open: 'Reopened for another look',
  in_progress: 'Crew assigned',
  fixed: 'Repaired — thank you for reporting',
}

const fixedNotes = [
  'Report received',
  'Your photo was removed because it did not show the problem.',
  'Reopened — residents say it is still broken',
  ...Object.values(suggestions),
]

// A custom note might match a UI label. Translate only the standard notes.
export function historyNote(note: string, t: Translate) {
  return fixedNotes.includes(note) ? t(note) : note
}
