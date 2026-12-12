import type { CategoryCounts, CityStatus, NeighborhoodCounts } from '../types'
import { useLanguage, useT } from '../i18n/useLanguage'
import useFetch from '../useFetch'
import { formatDays } from '../relativeTime'
import { getStatus } from '../api'
import { categories } from '../categories'
import { statuses } from '../statuses'
import { CategoryIcon } from '../components/CategoryChip'
import ReportCard from '../components/ReportCard'
import { CityStatusSkeleton } from '../components/Skeleton'

const groups = Object.values(statuses)

type OverviewProps = { data: CityStatus }

function Overview({ data }: OverviewProps) {
  const { t, locale } = useLanguage()
  const tiles = [{ key: 'reports', label: 'Total reports', text: 'text-strong' }, ...groups] as const
  const { avgDaysToFix, fixedLast30Days, totals } = data
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
        {tiles.map(({ key, label, text }) => (
          <div key={key} className="glass p-4 sm:p-5">
            <dt className="text-sm font-semibold">{t(label)}</dt>
            <dd className={'mt-1 text-2xl font-bold ' + text}>{totals[key].toLocaleString(locale)}</dd>
          </div>
        ))}
      </dl>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-[0.9375rem]">
        <div className="flex flex-wrap gap-2">
          <dt>{t('Fixed in the last 30 days')}</dt>
          <dd className={'font-bold ' + statuses.fixed.text}>{fixedLast30Days}</dd>
        </div>
        <div className="flex flex-wrap gap-2">
          <dt>{t('Average time to fix')}</dt>
          <dd className="font-bold">
            {avgDaysToFix == null ? t('No fixes yet') : formatDays(avgDaysToFix, locale)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

type CategoryBarProps = { row: CategoryCounts }

function CategoryBar({ row }: CategoryBarProps) {
  const t = useT()
  const category = categories[row.category]
  const total = row.open + row.inProgress + row.fixed
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 font-semibold">
        <span className={category.color}><CategoryIcon category={category} /></span>
        {t(category.label)}
      </div>
      <div className="flex h-3 overflow-hidden rounded-full bg-night">
        {groups.map(({ key, label, background }) => (
          <div key={key} className={background} title={t(label) + ' ' + row[key]}
            style={{ width: total ? (row[key] / total) * 100 + '%' : '0%' }} />
        ))}
      </div>
      {/* Labels below the bar stay readable even for a very small or zero segment. */}
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        {groups.map(({ key, label, background }) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className={'h-2 w-2 rounded-full ' + background} />
            {t(label)} <strong>{row[key]}</strong>
          </span>
        ))}
      </div>
    </div>
  )
}

type CategoryChartProps = { rows: CategoryCounts[] }

function CategoryChart({ rows }: CategoryChartProps) {
  const t = useT()
  return (
    <section className="glass flex min-w-0 flex-col p-4 sm:p-5">
      <h2 className="section-title">{t('Reports by category')}</h2>
      <div className="mt-5 flex flex-1 flex-col justify-between gap-6" aria-hidden="true">
        {rows.map((row) => <CategoryBar key={row.category} row={row} />)}
      </div>
      <table className="sr-only">
        <caption>{t('Reports by category and status')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('Category')}</th>
            {groups.map(({ key, label }) => <th key={key} scope="col">{t(label)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.category}>
              <th scope="row">{t(categories[row.category].label)}</th>
              {groups.map(({ key }) => <td key={key}>{row[key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

type NeighborhoodTableProps = { rows: NeighborhoodCounts[] }

function NeighborhoodTable({ rows }: NeighborhoodTableProps) {
  const { t, locale } = useLanguage()
  return (
    <section className="glass min-w-0 p-4 sm:p-5">
      <h2 className="section-title" id="neighborhoods">{t('Reports by neighborhood')}</h2>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="neighborhoods">
        <table className="w-full text-right text-sm" aria-labelledby="neighborhoods">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="text-left">{t('Neighborhood')}</th>
              {groups.map(({ key, label }) => <th key={key} scope="col" className="pl-3">{t(label)}</th>)}
              <th scope="col" className="py-2 pl-3">{t('Avg. days to fix')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-t border-edge">
                <th scope="row" className="py-2 text-left font-medium">{row.name}</th>
                {groups.map(({ key }) => <td key={key} className="pl-3">{row[key]}</td>)}
                <td className="pl-3">{row.avgDaysToFix?.toLocaleString(locale) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function StatusPage() {
  const t = useT()
  const { data, error, loading } = useFetch(getStatus, [])

  return (
    <div className="mx-auto my-6 w-[94%] max-w-6xl space-y-5 tabular-nums">
      <h1 className="page-title">{t('How Sarajevo is doing')}</h1>
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      {loading && <CityStatusSkeleton label={t('Loading city status…')} />}
      {data && (
        <>
          <Overview data={data} />
          <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
            <CategoryChart rows={data.byCategory} />
            <NeighborhoodTable rows={data.byNeighborhood} />
          </div>
          <section>
            <h2 className="section-title mb-4">{t('Most supported open problems')}</h2>
            {data.topOpen.length === 0 ? (
              <p className="glass p-5">{t('No open problems right now.')}</p>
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
