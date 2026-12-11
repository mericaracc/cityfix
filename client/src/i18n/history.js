export const suggestions = {
  open: 'Reopened for another look',
  in_progress: 'Crew assigned',
  fixed: 'Repaired — thank you for reporting',
}

const fixedNotes = [
  'Report received',
  'Reopened — residents say it is still broken',
  ...Object.values(suggestions),
]

// A custom note might match a UI label. Translate only the standard notes.
export function historyNote(note, t) {
  return fixedNotes.includes(note) ? t(note) : note
}
