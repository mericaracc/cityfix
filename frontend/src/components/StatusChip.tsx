import type { Status } from '../types'
import { useT } from '../i18n/useLanguage'
import { statuses } from '../statuses'

type StatusChipProps = { status: Status }

export default function StatusChip({ status }: StatusChipProps) {
  const t = useT()
  const { label, tone } = statuses[status]
  return (
    <span className="status-chip" data-tone={tone}>
      {t(label)}
    </span>
  )
}
