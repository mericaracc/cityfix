import type { PublicReport } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { statuses } from '../statuses'

const dayMs = 24 * 60 * 60 * 1000

function averageDaysToFix(fixed: PublicReport[]) {
  let totalMs = 0
  let count = 0
  for (const report of fixed) {
    // A reopened report can have several fixes. Count the first one only.
    const firstFix = report.history.find((entry) => entry.status === 'fixed')
    if (!firstFix) continue
    totalMs += Date.parse(firstFix.at) - Date.parse(report.createdAt)
    count++
  }
  return count ? Math.round(totalMs / count / dayMs) : null
}

type ImpactCardProps = { reports: PublicReport[] }

export default function ImpactCard({ reports }: ImpactCardProps) {
  const { t, locale } = useLanguage()
  const fixed = reports.filter((report) => report.status === 'fixed')
  const supporters = reports.reduce((sum, report) => sum + report.supporters, 0)
  const stats = [
    { label: 'Reports sent', value: reports.length, color: 'text-strong' },
    { label: statuses.fixed.label, value: fixed.length, color: statuses.fixed.text },
    { label: 'Neighbours who agreed', value: supporters, color: 'text-cyan' },
    { label: 'Average days to fix', value: averageDaysToFix(fixed), color: 'text-strong' },
  ]

  return (
    <section className="glass space-y-4 p-5" aria-labelledby="impact-title">
      <h2 id="impact-title" className="section-title">{t('Your impact')}</h2>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map(({ label, value, color }) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1">
            <dt className="text-sm font-semibold">{t(label)}</dt>
            <dd className={'text-2xl font-bold tabular-nums ' + color}>
              {value === null ? (
                <><span aria-hidden="true">—</span><span className="sr-only">{t('No fixes yet')}</span></>
              ) : value.toLocaleString(locale)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-edge pt-3 text-sm text-secondary">
        {t('When the city answers, people report again — thank you for helping {city}.', { city: t('Sarajevo') })}
      </p>
    </section>
  )
}
