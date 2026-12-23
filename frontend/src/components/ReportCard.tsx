import type { PublicReport, Support } from '../types'
import { useT } from '../i18n/useLanguage'
import { Link } from 'react-router'
import MeTooButton from './MeTooButton'
import { categories } from '../categories'
import { useRelativeTime } from '../relativeTime'
import { CategoryIcon } from './CategoryChip'
import StatusChip from './StatusChip'
import styles from './ReportCard.module.css'

type ReportCardProps = {
  report: PublicReport
  onShowMap?: () => void
  onSupportChange?: (code: string, support: Support) => void
}

export default function ReportCard({ report, onShowMap, onSupportChange }: ReportCardProps) {
  const t = useT()
  const relativeTime = useRelativeTime()
  const category = categories[report.category]
  return (
    <li className={styles.card}>
      <span className={styles.badge} data-tone={category.tone}>
        <CategoryIcon category={category} />
      </span>
      <div className={styles.details}>
        {/* Stretch the title link across the card, leaving actions above it. */}
        <h3 className={styles.title}>
          <Link className={styles.link} to={'/track/' + report.code}>
            {report.title}
          </Link>
        </h3>
        <div className={styles.meta}>
          <span>{report.neighborhood}</span>
          <span aria-hidden="true">·</span>
          <span>{t(category.label)}</span>
          {(report.photo || (report.status === 'fixed' && report.afterPhoto)) && (
            <svg role="img" aria-label={t('Has photo')} width="16" height="16" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="3" />
              <circle cx="8" cy="10" r="2" />
              <path d="m4 19 5-5 3 3 5-6 5 6" />
            </svg>
          )}
          <time className={styles.time} dateTime={report.createdAt}>{relativeTime(report.createdAt)}</time>
        </div>
        <div className={styles.actions}>
          <StatusChip status={report.status} />
          {onShowMap && (
            <button type="button" className={styles.showMap} onClick={onShowMap}>
              {t('Show on map')}<span className="visually-hidden"> {report.title}</span>
            </button>
          )}
          <div className={styles.support}>
            <MeTooButton report={report} onSupportChange={onSupportChange} />
          </div>
        </div>
      </div>
    </li>
  )
}
