import type { PublicReport, Support } from '../types'
import { useT } from '../i18n/useLanguage'
import { Link } from 'react-router'
import MeTooButton from './MeTooButton'
import { categories } from '../categories'
import { useRelativeTime } from '../relativeTime'
import { CategoryIcon } from './CategoryChip'
import StatusChip from './StatusChip'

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
    <li className="report-card">
      <span className={`category-badge ${category.color}`}>
        <CategoryIcon category={category} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {/* Stretch the title link across the card, leaving actions above it. */}
        <h3 className="text-base font-semibold leading-tight text-strong">
          <Link className="after:absolute after:inset-0 hover:underline" to={'/track/' + report.code}>
            {report.title}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-secondary">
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
          <time className="ml-auto text-muted" dateTime={report.createdAt}>{relativeTime(report.createdAt)}</time>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={report.status} />
          {onShowMap && (
            <button type="button" className="relative text-sm font-medium text-cyan hover:underline" onClick={onShowMap}>
              {t('Show on map')}<span className="sr-only"> {report.title}</span>
            </button>
          )}
          <div className="relative ml-auto empty:hidden">
            <MeTooButton report={report} onSupportChange={onSupportChange} />
          </div>
        </div>
      </div>
    </li>
  )
}
