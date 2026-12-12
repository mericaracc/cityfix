import type { HistoryEntry } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { statuses, statusKeys as steps } from '../statuses'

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
      <ol className="-mx-3 grid grid-cols-3 text-center text-sm">
        {steps.map((status, index) => {
          const { background, text, label } = statuses[status]
          const reached = index <= current
          const entry = reached && cycle.findLast(item => item.status === status)
          return (
            <li key={status} aria-current={index === current ? 'step' : undefined}
              className={`relative ${reached ? text : 'text-muted'}`}>
              {index < steps.length - 1 && (
                <span aria-hidden="true" className={`absolute left-1/2 top-4 h-0.5 w-full ${index < current ? background : 'bg-muted/50'}`} />
              )}
              <span aria-hidden="true" className={`relative mx-auto mb-2 grid h-8 w-8 place-items-center rounded-full font-bold
                ${reached ? background : 'border-2 border-muted bg-panel'}
                ${index === current ? 'ring-2 ring-current ring-offset-2 ring-offset-panel' : ''}`}>
                {reached && <span className="text-on-accent">✓</span>}
              </span>
              <span className="block font-semibold">{t(status === 'open' ? 'Received' : label)}</span>
              {entry && <time className="block text-xs text-muted" dateTime={entry.at}>{date(entry.at)}</time>}
            </li>
          )
        })}
      </ol>
      {reopened && <p className="mt-3 text-sm text-coral">{t('Reopened on {date}', { date: date(latest.at) })}</p>}
    </div>
  )
}
