import LineIcon from '../components/LineIcon'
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
import styles from './StatusPage.module.css'

const groups = Object.values(statuses)

type OverviewProps = { data: CityStatus }

function Overview({ data }: OverviewProps) {
  const { t, locale } = useLanguage()
  const tiles = [{ key: 'reports', label: 'Total reports', tone: 'strong' }, ...groups] as const
  const { avgDaysToFix, fixedLast30Days, totals } = data
  return (
    <div>
      <dl className={styles.tiles}>
        {tiles.map(({ key, label, tone }) => (
          <div key={key} className={`glass ${styles.tile}`}>
            <dt><span data-tone={tone}><LineIcon name={key} /></span>{t(label)}</dt>
            <dd data-tone={tone}>{totals[key].toLocaleString(locale)}</dd>
          </div>
        ))}
      </dl>
      <dl className={styles.stats}>
        <div>
          <dt>{t('Fixed in the last 30 days')}</dt>
          <dd data-tone={statuses.fixed.tone}>{fixedLast30Days}</dd>
        </div>
        <div>
          <dt>{t('Average time to fix')}</dt>
          <dd>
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
    <div className={styles.category}>
      <div className={styles.name}>
        <span data-tone={category.tone}><CategoryIcon category={category} /></span>
        {t(category.label)}
      </div>
      <div className={styles.bar}>
        {groups.map(({ key, label, tone }) => (
          <div key={key} data-tone={tone} title={t(label) + ' ' + row[key]}
            style={{ width: total ? (row[key] / total) * 100 + '%' : '0%' }} />
        ))}
      </div>
      {/* Labels below the bar stay readable even for a very small or zero segment. */}
      <div className={styles.labels}>
        {groups.map(({ key, label, tone }) => (
          <span key={key}>
            <span className={styles.dot} data-tone={tone} />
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
    <section className={`glass ${styles.chart}`}>
      <h2 className="section-title">{t('Reports by category')}</h2>
      <div className={styles.bars} aria-hidden="true">
        {rows.map((row) => <CategoryBar key={row.category} row={row} />)}
      </div>
      {/* A table ignores width: 1px, so the wrapper is the hidden box (else it widens the page at 320 px). */}
      <div className="visually-hidden">
        <table>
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
      </div>
    </section>
  )
}

type NeighborhoodTableProps = { rows: NeighborhoodCounts[] }

function NeighborhoodTable({ rows }: NeighborhoodTableProps) {
  const { t, locale } = useLanguage()
  return (
    <section className={`glass ${styles.neighborhoods}`}>
      <h2 className="section-title" id="neighborhoods">{t('Reports by neighborhood')}</h2>
      <div className={styles.scroll} tabIndex={0} role="region" aria-labelledby="neighborhoods">
        <table className={styles.table} aria-labelledby="neighborhoods">
          <thead>
            <tr>
              <th scope="col">{t('Neighborhood')}</th>
              {groups.map(({ key, label }) => <th key={key} scope="col">{t(label)}</th>)}
              <th scope="col">{t('Avg. days to fix')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                {groups.map(({ key }) => <td key={key}>{row[key]}</td>)}
                <td>{row.avgDaysToFix?.toLocaleString(locale) ?? '—'}</td>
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
  const { data, error, loading } = useFetch(getStatus)

  return (
    <div className={styles.page}>
      <h1 className="page-title">{t('How Sarajevo is doing')}</h1>
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      {loading && <CityStatusSkeleton label={t('Loading city status…')} />}
      {data && (
        <>
          <Overview data={data} />
          <div className={styles.breakdown}>
            <CategoryChart rows={data.byCategory} />
            <NeighborhoodTable rows={data.byNeighborhood} />
          </div>
          <section>
            <h2 className={`section-title ${styles.popular}`}>{t('Most supported open problems')}</h2>
            {data.topOpen.length === 0 ? (
              <p className={`glass ${styles.empty}`}>{t('No open problems right now.')}</p>
            ) : (
              <ul className={styles.reports}>
                {data.topOpen.map((report) => <ReportCard key={report.code} report={report} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
