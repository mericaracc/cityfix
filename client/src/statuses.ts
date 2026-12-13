import type { Status } from './types'

// Report statuses use snake_case. The city status totals use camelCase keys.
export const statuses = {
  open: {
    key: 'open', label: 'Open',
    tone: 'coral',
  },
  in_progress: {
    key: 'inProgress', label: 'In progress',
    tone: 'cyan',
  },
  fixed: {
    key: 'fixed', label: 'Fixed',
    tone: 'lime',
  },
} as const

export const statusKeys = Object.keys(statuses) as Status[]
