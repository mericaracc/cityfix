import { useT } from '../i18n/useLanguage'
import useFetch from '../useFetch'
import { Link } from 'react-router'
import { getMyReports } from '../api'
import { useAuth } from '../auth/AuthContext'
import ImpactCard from '../components/ImpactCard'
import ReportCard from '../components/ReportCard'
import { ImpactSkeleton, ReportsSkeleton } from '../components/Skeleton'
import SignOutButton from '../components/SignOutButton'

export default function AccountPage() {
  const t = useT()
  const { user } = useAuth()
  const { data, error, loading } = useFetch(getMyReports, [])
  const reports = data?.reports
  if (!user) return null

  return (
    <section className="mx-auto my-8 w-[92%] max-w-2xl space-y-5 [overflow-wrap:anywhere]">
      <h1 className="page-title">{t('Hi, {name}', { name: user.name })}</h1>
      <SignOutButton mobile />
      {loading && <ImpactSkeleton />}
      {reports && reports.length > 0 && <ImpactCard reports={reports} />}
      <h2 className="section-title">{t('My reports')}</h2>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
      {loading && <ReportsSkeleton label={t('Loading your reports…')} />}
      {reports?.length === 0 && (
        <div className="glass space-y-4 p-5">
          <p>{t('You haven’t reported any problems yet.')}</p>
          <Link className="primary" to="/report">{t('Report a problem')}</Link>
        </div>
      )}
      {reports && reports.length > 0 && (
        <ul className="space-y-3">
          {reports.map((report) => <ReportCard key={report.id} report={report} />)}
        </ul>
      )}
    </section>
  )
}
