import type { HistoryEntry } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { historyNote } from '../i18n/history'
import ReportProgress from './ReportProgress'
import StatusChip from './StatusChip'

type ReportHistoryProps = { history: HistoryEntry[] }

export default function ReportHistory({ history }: ReportHistoryProps) {
  const { t, locale } = useLanguage()
  return (
    <section className="glass space-y-5 p-5">
      <h2 className="section-title">{t('Status history')}</h2>
      <ReportProgress history={history} />
      <h3 className="border-t border-edge pt-4 font-bold">{t('All updates')}</h3>
      <ol className="ml-1">
        {history.map(({ status, at, note, by }, index) => (
          <li key={index} className="relative border-l border-muted/50 pb-6 pl-5 last:border-transparent last:pb-0">
            <span className="absolute -left-1.5 top-2 h-3 w-3 rounded-full bg-muted" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status={status} />
              <time className="text-sm text-muted" dateTime={at}>
                {new Date(at).toLocaleString(locale, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </time>
              {/* Only staff receive `by` from the server. */}
              {by && (
                <span className="text-sm text-muted">
                  · {by.role === 'admin' ? t('by {name} (staff)', { name: by.name }) : t('by {name} (resident)', { name: by.name })}
                </span>
              )}
            </div>
            <p className="mt-2 text-[0.9375rem]">{historyNote(note, t)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
