import { useT } from '../i18n/LanguageProvider'

export const statuses = {
  open: { label: 'Open', color: 'border-coral bg-coral/15 text-red-100' },
  in_progress: { label: 'In progress', color: 'border-cyan bg-cyan/15 text-cyan' },
  fixed: { label: 'Fixed', color: 'border-lime bg-lime/15 text-lime' },
}

export default function StatusChip({ status }) {
  const t = useT()
  const { label, color } = statuses[status]
  return (
    <span className={`rounded-lg border px-2.5 py-0.5 text-[0.9375rem] font-semibold ${color}`}>
      {t(label)}
    </span>
  )
}
