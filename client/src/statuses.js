// Report statuses use snake_case. The city status totals use camelCase keys.
export const statuses = {
  open: {
    key: 'open', label: 'Open',
    chip: 'border-coral bg-coral/15 text-red-100', background: 'bg-coral', text: 'text-coral',
  },
  in_progress: {
    key: 'inProgress', label: 'In progress',
    chip: 'border-cyan bg-cyan/15 text-cyan', background: 'bg-cyan', text: 'text-cyan',
  },
  fixed: {
    key: 'fixed', label: 'Fixed',
    chip: 'border-lime bg-lime/15 text-lime', background: 'bg-lime', text: 'text-lime',
  },
}
