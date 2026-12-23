import type { HistoryEntry } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { historyNote } from '../i18n/history'
import ReportProgress from './ReportProgress'
import StatusChip from './StatusChip'
import styles from './ReportHistory.module.css'

type ReportHistoryProps = { history: HistoryEntry[] }

export default function ReportHistory({ history }: ReportHistoryProps) {
  const { t, locale } = useLanguage()
  return (
    <section className={`glass ${styles.history}`}>
      <h2 className="section-title">{t('Status history')}</h2>
      <ReportProgress history={history} />
      <h3 className={styles.heading}>{t('All updates')}</h3>
      <ol className={styles.updates}>
        {history.map(({ status, at, note, by }, index) => (
          <li key={index}>
            <span className={styles.marker} aria-hidden="true" />
            <div className={styles.meta}>
              <StatusChip status={status} />
              <time className={styles.detail} dateTime={at}>
                {new Date(at).toLocaleString(locale, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </time>
              {/* Only staff receive `by` from the server. */}
              {by && (
                <span className={styles.detail}>
                  · {by.role === 'admin' ? t('by {name} (staff)', { name: by.name }) : t('by {name} (resident)', { name: by.name })}
                </span>
              )}
            </div>
            <p className={styles.note}>{historyNote(note, t)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
