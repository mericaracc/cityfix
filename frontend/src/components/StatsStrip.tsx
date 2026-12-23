import LineIcon from './LineIcon'
import type { ReportStats } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { formatDays } from '../relativeTime'
import styles from './StatsStrip.module.css'

type StatsStripProps = { stats: ReportStats }

export default function StatsStrip({ stats }: StatsStripProps) {
  const { t, locale } = useLanguage()
  const { total, fixed, avgDaysToFix } = stats
  const count = total.toLocaleString(locale)
  return (
    <p className={styles.stats}>
      <span><LineIcon name="reports" />{total === 1 ? t('{count} report', { count }) : t('{count} reports', { count })}</span>
      <span><LineIcon name="fixed" />{t('{count} fixed', { count: fixed.toLocaleString(locale) })}</span>
      {/* An empty history has no average repair time. */}
      <span><LineIcon name="inProgress" />{fixed > 0
        ? t('avg {duration}', { duration: formatDays(avgDaysToFix, locale) })
        : t('No fixes yet')}</span>
    </p>
  )
}
