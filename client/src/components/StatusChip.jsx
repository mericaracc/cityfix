import { useT } from '../i18n/LanguageProvider'
import { statuses } from '../statuses'

export default function StatusChip({ status }) {
  const t = useT()
  const { label, chip } = statuses[status]
  return (
    <span className={`rounded-lg border px-2.5 py-0.5 text-[0.9375rem] font-semibold ${chip}`}>
      {t(label)}
    </span>
  )
}
