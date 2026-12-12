import { useT } from '../i18n/LanguageProvider'
import { useEffect, useState } from 'react'
import { getSummary } from '../api'
import { categories } from '../categories'
import { statuses } from '../components/StatusChip'
import ReportQueue from '../components/admin/ReportQueue'
import SignOutButton from '../components/SignOutButton'

function SummaryCard({ title, counts, labels }) {
  const t = useT()
  return (
    <section className="glass p-5">
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <dl className="divide-y divide-edge text-sm">
        {Object.entries(labels).map(([key, item]) => (
          <div key={key} className="flex justify-between gap-4 py-2.5">
            <dt>{t(item.label)}</dt>
            <dd className="font-bold text-white">{counts[key] ?? 0}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function AdminDashboardPage() {
  const t = useT()
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')
  const [lastUpdate, setLastUpdate] = useState(null)

  useEffect(() => {
    // A slow response from before a save must not overwrite newer totals.
    let active = true
    setError('')
    getSummary()
      .then((data) => { if (active) setSummary(data) })
      .catch((err) => {
        if (active) {
          setSummary(null)
          setError(err.message)
        }
      })
    return () => { active = false }
  }, [lastUpdate])

  const users = { residents: { label: 'Residents' }, admins: { label: 'Admins' } }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">{t('Admin dashboard')}</h1>
        <SignOutButton mobile />
      </div>
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      {!summary && !error && <p role="status">{t('Loading summary…')}</p>}
      {summary && (
        <div className="grid gap-5 md:grid-cols-3">
          <SummaryCard title={t('Reports by status')} counts={summary.counts.byStatus} labels={statuses} />
          <SummaryCard title={t('Reports by category')} counts={summary.counts.byCategory} labels={categories} />
          <SummaryCard title={t('Users')} counts={summary.users} labels={users} />
        </div>
      )}
      <ReportQueue onUpdated={setLastUpdate} />
    </div>
  )
}
