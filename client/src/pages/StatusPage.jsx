import { useEffect, useState } from 'react'
import { getStatus } from '../api'
import { categories } from '../categories'
import { CategoryIcon } from '../components/CategoryChip'
import ReportCard from '../components/ReportCard'

const groups = [
  { key: 'open', label: 'Open', background: 'bg-coral', text: 'text-coral' },
  { key: 'inProgress', label: 'In progress', background: 'bg-cyan', text: 'text-cyan' },
  { key: 'fixed', label: 'Fixed', background: 'bg-lime', text: 'text-lime' },
]

function Overview({ data }) {
  const tiles = [{ key: 'reports', label: 'Total reports', text: 'text-white' }, ...groups]
  const { avgDaysToFix, fixedLast30Days, totals } = data
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
        {tiles.map(({ key, label, text }) => (
          <div key={key} className="glass p-4 sm:p-5">
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className={'mt-1 text-2xl font-bold ' + text}>{totals[key].toLocaleString('en')}</dd>
          </div>
        ))}
      </dl>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-[0.9375rem]">
        <div className="flex flex-wrap gap-2">
          <dt>Fixed in the last 30 days</dt>
          <dd className="font-bold text-lime">{fixedLast30Days}</dd>
        </div>
        <div className="flex flex-wrap gap-2">
          <dt>Average time to fix</dt>
          <dd className="font-bold">
            {avgDaysToFix == null ? 'No fixes yet' : avgDaysToFix + (avgDaysToFix === 1 ? ' day' : ' days')}
          </dd>
        </div>
      </dl>
    </div>
  )
}

function CategoryBar({ row }) {
  const category = categories[row.category]
  const total = row.open + row.inProgress + row.fixed
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 font-semibold">
        <span className={category.color}><CategoryIcon category={category} /></span>
        {category.label}
      </div>
      <div className="flex h-3 overflow-hidden rounded-full bg-night">
        {groups.map(({ key, label, background }) => (
          <div key={key} className={background} title={label + ' ' + row[key]}
            style={{ width: total ? (row[key] / total) * 100 + '%' : '0%' }} />
        ))}
      </div>
      {/* Labels below the bar stay readable even for a very small or zero segment. */}
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        {groups.map(({ key, label, background }) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className={'h-2 w-2 rounded-full ' + background} />
            {label} <strong>{row[key]}</strong>
          </span>
        ))}
      </div>
    </div>
  )
}

function CategoryChart({ rows }) {
  return (
    <section className="glass flex min-w-0 flex-col p-4 sm:p-5">
      <h2 className="section-title">Reports by category</h2>
      <div className="mt-5 flex flex-1 flex-col justify-between gap-6" aria-hidden="true">
        {rows.map((row) => <CategoryBar key={row.category} row={row} />)}
      </div>
      <table className="sr-only">
        <caption>Reports by category and status</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            {groups.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.category}>
              <th scope="row">{categories[row.category].label}</th>
              {groups.map(({ key }) => <td key={key}>{row[key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function NeighborhoodTable({ rows }) {
  return (
    <section className="glass min-w-0 p-4 sm:p-5">
      <h2 className="section-title" id="neighborhoods">Reports by neighborhood</h2>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="neighborhoods">
        <table className="w-full text-right text-sm" aria-labelledby="neighborhoods">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="text-left">Neighborhood</th>
              {groups.map(({ key, label }) => <th key={key} scope="col" className="pl-3">{label}</th>)}
              <th scope="col" className="py-2 pl-3">Avg. days to fix</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-t border-edge">
                <th scope="row" className="py-2 text-left font-medium">{row.name}</th>
                {groups.map(({ key }) => <td key={key} className="pl-3">{row[key]}</td>)}
                <td className="pl-3">{row.avgDaysToFix ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function StatusPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getStatus()
      .then((result) => { if (active) setData(result) })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }, [])

  return (
    <div className="mx-auto my-6 w-[94%] max-w-6xl space-y-5 tabular-nums">
      <h1 className="page-title">How Sarajevo is doing</h1>
      {error && <p className="error-box" role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading city status…</p>}
      {data && (
        <>
          <Overview data={data} />
          <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
            <CategoryChart rows={data.byCategory} />
            <NeighborhoodTable rows={data.byNeighborhood} />
          </div>
          <section>
            <h2 className="section-title mb-4">Most supported open problems</h2>
            {data.topOpen.length === 0 ? (
              <p className="glass p-5">No open problems right now.</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {data.topOpen.map((report) => <ReportCard key={report.code} report={report} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
