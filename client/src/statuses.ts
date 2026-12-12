import type { Status } from './types'

// Report statuses use snake_case. The city status totals use camelCase keys.
export const statuses = {
  open: {
    key: 'open', label: 'Open',
    chip: 'border-coral bg-coral/15 text-danger-ink', background: 'bg-coral', text: 'text-coral',
  },
  in_progress: {
    key: 'inProgress', label: 'In progress',
    chip: 'border-cyan bg-cyan/15 text-cyan-ink', background: 'bg-cyan', text: 'text-cyan',
  },
  fixed: {
    key: 'fixed', label: 'Fixed',
    chip: 'border-lime bg-lime/15 text-lime-ink', background: 'bg-lime', text: 'text-lime',
  },
} as const

export const statusKeys = Object.keys(statuses) as Status[]
