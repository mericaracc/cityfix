import type { PublicReport, Support } from '../types'
import { useT } from '../i18n/useLanguage'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { categories } from '../categories'
import { CategoryIcon } from './CategoryChip'
import { ImpactSummary } from './ReportImpact'
import MeTooButton from './MeTooButton'
import StatusChip from './StatusChip'
import styles from './ReportPreview.module.css'

type ReportPreviewProps = {
  report: PublicReport
  onClose: () => void
  onSupportChange: (code: string, support: Support) => void
}

// The details of a pin, shown over the bottom of the home map.
export default function ReportPreview({ report, onClose, onSupportChange }: ReportPreviewProps) {
  const t = useT()
  const heading = useRef<HTMLHeadingElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  function dismiss() {
    onClose()
    opener.current?.focus()
  }
  const category = categories[report.category]
  // A fixed report shows the repair. Pending photos only reach their author.
  const photo = report.status === 'fixed' && report.afterPhoto ? report.afterPhoto : report.photo

  // Keyboard users opened this with a pin button, so take them to it.
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement && document.activeElement !== heading.current) {
      opener.current = document.activeElement
    }
    heading.current?.focus()
  }, [report.code])

  return (
    <section className={`glass ${styles.card}`} aria-labelledby="preview-title"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          dismiss()
        }
      }}>
      {photo && <img src={photo} alt={t('Photo of: {title}', { title: report.title })} className={styles.photo} />}
      <div className={styles.body}>
        <div className={styles.header}>
          <h2 id="preview-title" ref={heading} tabIndex={-1} className={styles.title}>{report.title}</h2>
          <button type="button" className={`icon-button ${styles.close}`} onClick={dismiss}
            aria-label={t('Close details')} title={t('Close details')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className={styles.meta}>
          <span className={styles.category} data-tone={category.tone}>
            <CategoryIcon category={category} />
            {t(category.label)}
          </span>
          <span>{report.neighborhood}</span>
          <StatusChip status={report.status} />
        </div>
        <p className={styles.description}>{report.description}</p>
        <ImpactSummary value={report} />
        <div className={styles.actions}>
          <MeTooButton report={report} onSupportChange={onSupportChange} />
          <Link className="text-link" to={'/track/' + report.code}>
            {t('View details')}<span className="visually-hidden"> {report.title}</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
