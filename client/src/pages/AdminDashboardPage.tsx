import { Link } from 'react-router'
import type { PublicReport } from '../types'
import { useT } from '../i18n/useLanguage'
import { useState } from 'react'
import useFetch from '../useFetch'
import { getSummary } from '../api'
import { categories } from '../categories'
import { statuses } from '../statuses'
import { Feedback } from '../components/Community'
import PhotoReview from '../components/admin/PhotoReview'
import ReportQueue from '../components/admin/ReportQueue'
import SignOutButton from '../components/SignOutButton'
import { SummarySkeleton } from '../components/Skeleton'
import styles from './AdminDashboardPage.module.css'

type SummaryCardProps = {
  title: string
  counts: Record<string, number>
  labels: Record<string, { label: string }>
  chart?: boolean
}

function SummaryCard({ title, counts, labels, chart }: SummaryCardProps) {
  const t = useT()
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
  return (
    <section className={`glass ${styles.card}`}>
      <h2>{title}</h2>
      <dl className={styles.counts}>
        {Object.entries(labels).map(([key, item]) => (
          <div key={key}>
            <dt>{t(item.label)}</dt>
            <dd>{counts[key] ?? 0}</dd>
            {chart && <dd aria-hidden="true" className={styles.bar}>
              <span style={{ width: ((counts[key] ?? 0) / (total || 1)) * 100 + '%' }} />
            </dd>}
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function AdminDashboardPage() {
  const t = useT()
  const [lastUpdate, setLastUpdate] = useState<PublicReport | null>(null)
  const { data: summary, error, loading } = useFetch(getSummary, [lastUpdate])

  const users = { residents: { label: 'Residents' }, admins: { label: 'Admins' } }

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <h1 className="page-title">{t('Admin dashboard')}</h1>
        <Link className="secondary" to="/alerts">{t('Manage city alerts')}</Link>
        <SignOutButton mobile />
      </div>
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      {loading && <SummarySkeleton label={t('Loading summary…')} />}
      {summary && (
        <div className={styles.summary}>
          <SummaryCard chart title={t('Reports by status')} counts={summary.counts.byStatus} labels={statuses} />
          <SummaryCard chart title={t('Reports by category')} counts={summary.counts.byCategory} labels={categories} />
          <SummaryCard title={t('Users')} counts={summary.users} labels={users} />
        </div>
      )}
      <Feedback key={lastUpdate?.code + String(lastUpdate?.status)} />
      <PhotoReview count={summary?.photosToReview ?? 0} onUpdated={setLastUpdate} />
      <ReportQueue onUpdated={setLastUpdate} />
    </div>
  )
}
