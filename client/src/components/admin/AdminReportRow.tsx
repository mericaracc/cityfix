import type { PublicReport, StatusChange } from '../../types'
import { useT } from '../../i18n/useLanguage'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { categories } from '../../categories'
import { useRelativeTime } from '../../relativeTime'
import { CategoryIcon } from '../CategoryChip'
import StatusChip from '../StatusChip'
import StatusUpdatePanel from './StatusUpdatePanel'

type AdminReportRowProps = {
  report: PublicReport
  editing: boolean
  updated: boolean
  saving: boolean
  onToggle: () => void
  onSave: (changes: StatusChange) => Promise<void>
}

export default function AdminReportRow({ report, editing, updated, saving, onToggle, onSave }: AdminReportRowProps) {
  const t = useT()
  const relativeTime = useRelativeTime()
  const category = categories[report.category]
  // Return focus to this row when its form closes.
  const updateButton = useRef<HTMLButtonElement>(null)

  // After saving, React has closed the form and enabled the button again.
  useEffect(() => {
    if (updated) updateButton.current?.focus()
  }, [updated])

  function cancel() {
    onToggle()
    updateButton.current?.focus()
  }

  return (
    <li className="p-4 max-lg:glass sm:p-5">
      <div className="grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_10rem_7rem_14rem]">
        <div className="space-y-1 [overflow-wrap:anywhere]">
          <Link to={'/track/' + report.code} className="text-link text-sm tracking-wide">
            {report.code}
          </Link>
          <h3 className="text-base font-semibold leading-tight text-strong">{report.title}</h3>
          <p className="text-sm text-secondary">{report.neighborhood}</p>
        </div>
        <span className={`flex w-fit items-center gap-1.5 rounded-lg border border-current px-2 py-1 text-[0.9375rem] ${category.color}`}>
          <CategoryIcon category={category} />
          <span className="font-semibold text-strong">{t(category.label)}</span>
        </span>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm lg:flex-col">
          <span className="font-semibold">{t('+{count} me too', { count: report.supporters })}</span>
          <time className="text-muted" dateTime={report.createdAt}>{relativeTime(report.createdAt)}</time>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusChip status={report.status} />
          <button
            ref={updateButton}
            type="button"
            className="secondary aria-expanded:border-coral aria-expanded:bg-coral/10"
            disabled={saving}
            aria-expanded={editing}
            aria-controls={editing ? 'update-' + report.code : undefined}
            onClick={onToggle}
          >
            {t('Update')}<span className="sr-only"> {report.code}</span>
          </button>
        </div>
      </div>
      {editing && (
        <StatusUpdatePanel report={report} saving={saving} onSave={onSave} onCancel={cancel} />
      )}
    </li>
  )
}
