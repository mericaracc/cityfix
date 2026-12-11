import { useLanguage } from '../i18n/LanguageProvider'
import { formatDays } from '../relativeTime'

export default function StatsStrip({ stats }) {
  const { t, locale } = useLanguage()
  const { total, fixed, avgDaysToFix } = stats
  const count = total.toLocaleString(locale)
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium sm:gap-x-3">
      <span>{total === 1 ? t('{count} report', { count }) : t('{count} reports', { count })}</span>
      <span aria-hidden="true" className="text-sm text-muted">•</span>
      <span>{t('{count} fixed', { count: fixed.toLocaleString(locale) })}</span>
      {avgDaysToFix != null && (
        <>
          <span aria-hidden="true" className="text-sm text-muted">•</span>
          <span>{t('avg {duration}', { duration: formatDays(avgDaysToFix, locale) })}</span>
        </>
      )}
    </p>
  )
}
