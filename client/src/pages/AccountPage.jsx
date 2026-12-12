import { useT } from '../i18n/LanguageProvider'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyReports } from '../api'
import { useAuth } from '../auth/AuthContext'
import ReportCard from '../components/ReportCard'
import SignOutButton from '../components/SignOutButton'

export default function AccountPage() {
  const t = useT()
  const { user } = useAuth()
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyReports()
      .then((data) => setReports(data.reports))
      .catch((err) => setError(err.message))
  }, [])

  return (
    <section className="mx-auto my-8 w-[92%] max-w-2xl space-y-5 [overflow-wrap:anywhere]">
      <h1 className="page-title">{t('Hi, {name}', { name: user.name })}</h1>
      <SignOutButton mobile />
      <h2 className="section-title">{t('My reports')}</h2>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
      {!reports && !error && <p role="status">{t('Loading your reports…')}</p>}
      {reports?.length === 0 && (
        <div className="glass space-y-4 p-5">
          <p>{t('You haven’t reported any problems yet.')}</p>
          <Link className="primary" to="/report">{t('Report a problem')}</Link>
        </div>
      )}
      {reports?.length > 0 && (
        <ul className="space-y-3">
          {reports.map((report) => <ReportCard key={report.id} report={report} />)}
        </ul>
      )}
    </section>
  )
}
