import type { HistoryEntry } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { statuses, statusKeys as steps } from '../statuses'
import styles from './ReportProgress.module.css'

type ReportProgressProps = { history: HistoryEntry[] }

export default function ReportProgress({ history }: ReportProgressProps) {
  const { t, locale } = useLanguage()
  // Status changes are appended, even when a repair is reopened.
  const latest = history.at(-1)
  if (!latest) return null
  const current = steps.indexOf(latest.status)
  const reopened = latest.status === 'open' && history.some(entry => entry.status === 'fixed')
  // A new repair can skip a step that appeared in an earlier repair.
  const cycle = history.slice(history.findLastIndex(entry => entry.status === 'open'))
  const date = (at: string) => new Date(at).toLocaleDateString(locale)

  return (
    <div>
      <ol className={styles.steps}>
        {steps.map((status, index) => {
          const { tone, label } = statuses[status]
          const reached = index <= current
          const entry = reached && cycle.findLast(item => item.status === status)
          return (
            <li key={status} aria-current={index === current ? 'step' : undefined}
              data-tone={reached ? tone : undefined}>
              {index < steps.length - 1 && (
                <span aria-hidden="true" className={styles.line} />
              )}
              <span aria-hidden="true" className={styles.marker}>
                {reached && <span>✓</span>}
              </span>
              <span className={styles.label}>{t(status === 'open' ? 'Received' : label)}</span>
              {entry && <time dateTime={entry.at}>{date(entry.at)}</time>}
            </li>
          )
        })}
      </ol>
      {reopened && <p className={styles.reopened}>{t('Reopened on {date}', { date: date(latest.at) })}</p>}
    </div>
  )
}
