import type { PublicReport, StatusChange } from '../../types'
import { useT } from '../../i18n/useLanguage'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { categories } from '../../categories'
import { useRelativeTime } from '../../relativeTime'
import { CategoryIcon } from '../CategoryChip'
import StatusChip from '../StatusChip'
import StatusUpdatePanel from './StatusUpdatePanel'
import styles from './AdminReportRow.module.css'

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
    <li className={styles.row}>
      <div className={styles.summary}>
        <div className={styles.details}>
          <Link to={'/track/' + report.code} className="text-link">
            {report.code}
          </Link>
          <h3>{report.title}</h3>
          <p>{report.neighborhood}</p>
        </div>
        <span className={styles.category} data-tone={category.tone}>
          <CategoryIcon category={category} />
          <span>{t(category.label)}</span>
        </span>
        <div className={styles.support}>
          <span>{t('+{count} me too', { count: report.supporters })}</span>
          <time dateTime={report.createdAt}>{relativeTime(report.createdAt)}</time>
        </div>
        <div className={styles.actions}>
          <StatusChip status={report.status} />
          <button
            ref={updateButton}
            type="button"
            className={`secondary ${styles.update}`}
            disabled={saving}
            aria-expanded={editing}
            aria-controls={editing ? 'update-' + report.code : undefined}
            onClick={onToggle}
          >
            {t('Update')}<span className="visually-hidden"> {report.code}</span>
          </button>
        </div>
      </div>
      {editing && (
        <StatusUpdatePanel report={report} saving={saving} onSave={onSave} onCancel={cancel} />
      )}
    </li>
  )
}
