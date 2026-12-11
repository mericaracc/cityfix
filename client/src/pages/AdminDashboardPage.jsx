import { useEffect, useState } from 'react'
import { getSummary } from '../api'
import { categories } from '../categories'
import { statuses } from '../components/StatusChip'

function SummaryCard({ title, counts, labels }) {
  return (
    <section className="glass p-6">
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      <dl className="divide-y divide-edge">
        {Object.entries(labels).map(([key, item]) => (
          <div key={key} className="flex justify-between gap-4 py-3">
            <dt>{item.label}</dt>
            <dd className="font-bold text-white">{counts[key] ?? 0}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getSummary().then(setSummary).catch((err) => setError(err.message))
  }, [])

  const users = { residents: { label: 'Residents' }, admins: { label: 'Admins' } }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="mb-7 text-3xl font-extrabold text-white">Admin dashboard</h1>
      {error && <p className="error-box" role="alert">{error}</p>}
      {!summary && !error && <p role="status">Loading summary…</p>}
      {summary && (
        <div className="grid gap-5 md:grid-cols-3">
          <SummaryCard title="Reports by status" counts={summary.counts.byStatus} labels={statuses} />
          <SummaryCard title="Reports by category" counts={summary.counts.byCategory} labels={categories} />
          <SummaryCard title="Users" counts={summary.users} labels={users} />
        </div>
      )}
    </div>
  )
}
