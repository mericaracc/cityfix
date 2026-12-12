import type { PublicReport } from '../types'
import { useT } from '../i18n/useLanguage'
import { useState } from 'react'
import useFetch from '../useFetch'
import { getSummary } from '../api'
import { categories } from '../categories'
import { statuses } from '../statuses'
import PhotoReview from '../components/admin/PhotoReview'
import ReportQueue from '../components/admin/ReportQueue'
import SignOutButton from '../components/SignOutButton'
import { SummarySkeleton } from '../components/Skeleton'

type SummaryCardProps = {
  title: string
  counts: Record<string, number>
  labels: Record<string, { label: string }>
}

function SummaryCard({ title, counts, labels }: SummaryCardProps) {
  const t = useT()
  return (
    <section className="glass p-5">
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <dl className="divide-y divide-edge text-sm">
        {Object.entries(labels).map(([key, item]) => (
          <div key={key} className="flex justify-between gap-4 py-2.5">
            <dt>{t(item.label)}</dt>
            <dd className="font-bold text-strong">{counts[key] ?? 0}</dd>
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
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{t('Admin dashboard')}</h1>
        <SignOutButton mobile />
      </div>
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      {loading && <SummarySkeleton label={t('Loading summary…')} />}
      {summary && (
        <div className="grid gap-5 md:grid-cols-3">
          <SummaryCard title={t('Reports by status')} counts={summary.counts.byStatus} labels={statuses} />
          <SummaryCard title={t('Reports by category')} counts={summary.counts.byCategory} labels={categories} />
          <SummaryCard title={t('Users')} counts={summary.users} labels={users} />
        </div>
      )}
      <PhotoReview count={summary?.photosToReview ?? 0} onUpdated={setLastUpdate} />
      <ReportQueue onUpdated={setLastUpdate} />
    </div>
  )
}
