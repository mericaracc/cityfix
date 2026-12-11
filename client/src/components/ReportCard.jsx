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

export default function ReportCard({ report, onClick }) {
  const category = categories[report.category]
  return (
    <li>
      <button type="button" className="report-card" onClick={onClick}>
        <span className="sr-only">Show on map</span>
        <span className={`category-badge ${category.color}`}>
          <CategoryIcon category={category} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-lg font-bold leading-tight tracking-tight text-white xl:text-xl">
            {report.title}
          </span>
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <svg viewBox="0 0 16 20" className="w-3.5 shrink-0 fill-muted" aria-hidden="true">
              <path fillRule="evenodd" d="M8 0a8 8 0 0 1 8 8q0 4-8 12Q0 12 0 8a8 8 0 0 1 8-8Zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
            </svg>
            {report.neighborhood}
          </span>
          <span className="flex flex-wrap justify-between gap-1 text-sm text-slate-300">
            <span>{category.label}</span>
            <time dateTime={report.createdAt}>{relativeTime(report.createdAt)}</time>
          </span>
          <span className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <StatusChip status={report.status} />
            <span className="rounded-lg border border-muted/70 px-2.5 py-1 text-sm font-semibold">
              +{report.supporters} me too
            </span>
          </span>
        </span>
      </button>
    </li>
  )
}
