import { useEffect, useState } from 'react'
import type { Category, Point, PublicReport } from '../types'
import { useT } from '../i18n/useLanguage'
import { errorMessage } from '../errors'
import { getNearbyReports } from '../api'
import ReportCard from './ReportCard'
import styles from './NearbyReports.module.css'

type NearbyReportsProps = { pin: Point; category: Category }

export default function NearbyReports({ pin, category }: NearbyReportsProps) {
  const t = useT()
  // ReportPage gives each pin/category pair a new key.
  const [data, setData] = useState<{ reports: PublicReport[] } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getNearbyReports(pin, category).then(result => {
      if (active) setData(result)
    }).catch((err: unknown) => {
      if (active) setError(errorMessage(err))
    })
    return () => { active = false }
  }, [pin, category])

  if (error) return <p className="error-box" role="alert">{t('Could not check nearby reports.')} {t(error)}</p>
  if (!data) return <p className={styles.message} role="status">{t('Checking nearby reports…')}</p>
  const { reports } = data
  if (!reports.length) return <p className={styles.message} role="status">{t('No similar reports within 150 m.')}</p>

  return (
    <section className={styles.nearby}>
      <h2 className="section-title">{t('Already reported nearby?')}</h2>
      <p className={styles.hint} role="status">
        {reports.every(report => report.isMine)
          ? t('You have already reported a similar problem nearby.')
          : t('If you see the same problem within 150 m, select “Me too” to support it.')}
      </p>
      <ul className={styles.reports}>
        {reports.map((report) => <ReportCard key={report.id} report={report} />)}
      </ul>
    </section>
  )
}
