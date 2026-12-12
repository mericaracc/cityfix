import type { ReportStats } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { formatDays } from '../relativeTime'

type StatsStripProps = { stats: ReportStats }

export default function StatsStrip({ stats }: StatsStripProps) {
  const { t, locale } = useLanguage()
  const { total, fixed, avgDaysToFix } = stats
  const count = total.toLocaleString(locale)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium sm:gap-x-3">
      <span>{total === 1 ? t('{count} report', { count }) : t('{count} reports', { count })}</span>
      <span aria-hidden="true" className="text-sm text-muted">•</span>
      <span>{t('{count} fixed', { count: fixed.toLocaleString(locale) })}</span>
      {/* The API sends 0 when nothing is fixed yet; "avg 0 days" would mislead. */}
      {fixed > 0 && (
        <>
          <span aria-hidden="true" className="text-sm text-muted">•</span>
          <span>{t('avg {duration}', { duration: formatDays(avgDaysToFix, locale) })}</span>
        </>
      )}
    </p>
  )
}
