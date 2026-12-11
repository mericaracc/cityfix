import { Link } from 'react-router-dom'
import MeTooButton from './MeTooButton'
import { categories } from '../categories'
import { CategoryIcon } from './CategoryChip'
import StatusChip from './StatusChip'

function relativeTime(date) {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes + 'm ago'
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago'
  return Math.floor(minutes / 1440) + 'd ago'
}

export default function ReportCard({ report, onShowMap, onSupportChange }) {
  const category = categories[report.category]
  return (
    <li className="report-card">
      <span className={`category-badge ${category.color}`}>
        <CategoryIcon category={category} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {/* Stretch the title link across the card, leaving actions above it. */}
        <h3 className="text-base font-semibold leading-tight text-white">
          <Link className="after:absolute after:inset-0 hover:underline" to={'/track/' + report.code}>
            {report.title}
          </Link>
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-300">
          <span>{report.neighborhood}</span>
          <span aria-hidden="true">·</span>
          <span>{category.label}</span>
          <time className="ml-auto text-muted" dateTime={report.createdAt}>{relativeTime(report.createdAt)}</time>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={report.status} />
          {onShowMap && (
            <button type="button" className="relative text-sm font-medium text-cyan hover:underline" onClick={onShowMap}>
              Show on map<span className="sr-only"> {report.title}</span>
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
