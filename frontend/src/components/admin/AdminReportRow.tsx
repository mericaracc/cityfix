import { ImpactSummary } from '../ReportImpact'
import type { PublicReport, StatusChange } from '../../types'
import { useT } from '../../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { errorMessage } from '../../errors'
import { Link } from 'react-router'
import { categories } from '../../categories'
import { useRelativeTime } from '../../relativeTime'
import { CategoryIcon } from '../CategoryChip'
import StatusChip from '../StatusChip'
import StatusUpdatePanel from './StatusUpdatePanel'
import styles from './AdminReportRow.module.css'

type AdminReportRowProps = {
  report: PublicReport
  priority?: { score: number; label: string; tone: string }
  editing: boolean
  updated: boolean
  saving: boolean
  onToggle: () => void
  onSave: (changes: StatusChange) => Promise<void>
  onDelete: () => Promise<void>
}

export default function AdminReportRow({ report, priority, editing, updated, saving, onToggle, onSave, onDelete }: AdminReportRowProps) {
  const t = useT()
  const relativeTime = useRelativeTime()
  const category = categories[report.category]
  // Return focus to this row when its form closes.
  const updateButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  // After saving, React has closed the form and enabled the button again.
  useEffect(() => {
    if (updated) updateButton.current?.focus()
  }, [updated])

  // Move focus to the question's first button when it opens.
  useEffect(() => {
    if (confirming) confirmButton.current?.focus()
  }, [confirming])

  function cancel() {
    onToggle()
    updateButton.current?.focus()
  }

  function cancelDelete() {
    setConfirming(false)
    setError('')
    deleteButton.current?.focus()
  }

  async function confirmDelete() {
    setError('')
    try {
      await onDelete()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <li className={styles.row}>
      <div className={styles.summary}>
        <div className={styles.details}>
          <Link to={'/track/' + report.code} className="text-link">
            {report.code}
          </Link>
          <h3>{report.title}</h3>
          <ImpactSummary value={report} />
          <p>{report.neighborhood}</p>
          {priority && priority.score >= 0 && (
            <strong data-tone={priority.tone}>{t('Priority')} · {t(priority.label)} ({priority.score})</strong>
          )}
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
          <div className={styles.buttons}>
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
            <button
              ref={deleteButton}
              type="button"
              className={`secondary ${styles.delete}`}
              disabled={saving || editing}
              onClick={() => setConfirming(true)}
            >
              {t('Delete')}<span className="visually-hidden"> {report.code}</span>
            </button>
          </div>
        </div>
      </div>
      {confirming && (
        <div className={styles.confirmation}>
          <p id={'delete-question-' + report.code}>{t('Delete this report? This cannot be undone.')}</p>
          <div className={styles.buttons}>
              <button ref={confirmButton} type="button" className="primary" disabled={saving}
                aria-describedby={'delete-question-' + report.code} onClick={confirmDelete}>
                {t('Yes, delete')}
              </button>
              <button type="button" className="secondary" disabled={saving}
                aria-describedby={'delete-question-' + report.code} onClick={cancelDelete}>
                {t('Cancel')}
              </button>
          </div>
          {error && <p role="alert" className="error-box">{t(error)}</p>}
        </div>
      )}
      {editing && (
        <StatusUpdatePanel report={report} saving={saving} onSave={onSave} onCancel={cancel} />
      )}
    </li>
  )
}
