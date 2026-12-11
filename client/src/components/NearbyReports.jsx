import { useT } from '../i18n/LanguageProvider'
import { useEffect, useState } from 'react'
import { getNearbyReports } from '../api'
import ReportCard from './ReportCard'

export default function NearbyReports({ pin, category }) {
  const t = useT()
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // Ignore a slow response if the resident moves the pin or changes category.
    let active = true
    getNearbyReports(pin, category)
      .then((data) => { if (active) setReports(data.reports) })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }, [pin, category])

  if (error) return <p className="error-box" role="alert">{t('Could not check nearby reports.')} {t(error)}</p>
  if (!reports) return <p className="text-sm text-muted" role="status">{t('Checking nearby reports…')}</p>
  if (!reports.length) return <p className="text-sm text-muted" role="status">{t('No similar reports within 150 m.')}</p>

  return (
    <section className="space-y-3">
      <h2 className="section-title">{t('Already reported nearby?')}</h2>
      <p className="text-sm text-slate-300" role="status">
        {t('If you see the same problem within 150 m, select “Me too” to support it.')}
      </p>
      <ul className="space-y-3">
        {reports.map((report) => <ReportCard key={report.id} report={report} />)}
      </ul>
    </section>
  )
}
