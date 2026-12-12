import type { Status } from '../types'
import { useT } from '../i18n/useLanguage'
import { statuses } from '../statuses'

type StatusChipProps = { status: Status }

export default function StatusChip({ status }: StatusChipProps) {
  const t = useT()
  const { label, chip } = statuses[status]
  return (
    <span className={`rounded-lg border px-2.5 py-0.5 text-[0.9375rem] font-semibold ${chip}`}>
      {t(label)}
    </span>
  )
}
