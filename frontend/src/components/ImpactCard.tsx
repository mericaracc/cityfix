import LineIcon from './LineIcon'
import type { PublicReport } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { statuses } from '../statuses'
import styles from './ImpactCard.module.css'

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
    { icon: 'reports', label: 'Reports sent', value: reports.length, tone: 'strong' },
    { icon: 'fixed', label: statuses.fixed.label, value: fixed.length, tone: statuses.fixed.tone },
    { icon: 'people', label: 'Neighbours who agreed', value: supporters, tone: 'cyan' },
    { icon: 'inProgress', label: 'Average days to fix', value: averageDaysToFix(fixed), tone: 'amber' },
  ] as const

  return (
    <section className={`glass ${styles.impact}`} aria-labelledby="impact-title">
      <h2 id="impact-title" className="section-title">{t('Your impact')}</h2>
      <dl className={styles.stats}>
        {stats.map(({ icon, label, value, tone }) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd data-tone={tone}>
              <LineIcon name={icon} />
              {value === null ? (
                <><span aria-hidden="true">—</span><span className="visually-hidden">{t('No fixes yet')}</span></>
              ) : value.toLocaleString(locale)}
            </dd>
          </div>
        ))}
      </dl>
      <p className={styles.message}>
        {t('When the city answers, people report again — thank you for helping {city}.', { city: t('Sarajevo') })}
      </p>
    </section>
  )
}
