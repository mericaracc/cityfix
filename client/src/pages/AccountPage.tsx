import { useT } from '../i18n/useLanguage'
import useFetch from '../useFetch'
import { Link } from 'react-router'
import { getMyReports } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Follows } from '../components/Community'
import ImpactCard from '../components/ImpactCard'
import ReportCard from '../components/ReportCard'
import { ImpactSkeleton, ReportsSkeleton } from '../components/Skeleton'
import SignOutButton from '../components/SignOutButton'
import styles from './AccountPage.module.css'

export default function AccountPage() {
  const t = useT()
  const { user } = useAuth()
  const { data, error, loading } = useFetch(getMyReports)
  const reports = data?.reports
  if (!user) return null
  const names = user.name.trim().split(/\s+/)
  const initials = (names[0][0] + (names.length > 1 ? names[names.length - 1][0] : '')).toUpperCase()

  return (
    <section className={styles.account}>
      <h1 className={`page-title ${styles.welcome}`}>
        <span className={styles.avatar} aria-hidden="true">{initials}</span>
        {t('Hi, {name}', { name: user.name })}
      </h1>
      <SignOutButton mobile />
      {loading && <ImpactSkeleton />}
      {reports && reports.length > 0 && <ImpactCard reports={reports} />}
      {reports?.length === 0 && (
        <section className={`glass ${styles.start}`}>
          <h2 className="section-title">{t('Welcome to CityFix')}</h2>
          <ol>
            <li><Link className="text-link" to="/">{t('Explore your neighborhood')}</Link></li>
            <li><Link className="text-link" to="/report">{t('Report your first problem')}</Link></li>
            <li><a className="text-link" href="#follow-neighborhoods">{t('Follow local updates')}</a></li>
          </ol>
        </section>
      )}
      <Follows />
      <h2 className="section-title">{t('My reports')}</h2>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
      {loading && <ReportsSkeleton label={t('Loading your reports…')} />}
      {reports?.length === 0 && (
        <div className={`glass ${styles.empty}`}>
          <p>{t('You haven’t reported any problems yet.')}</p>
        </div>
      )}
      {reports && reports.length > 0 && (
        <ul className={styles.reports}>
          {reports.map((report) => <ReportCard key={report.id} report={report} />)}
        </ul>
      )}
    </section>
  )
}
