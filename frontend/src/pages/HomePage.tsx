import type { Category, PublicReport, Support } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { lazy, Suspense, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getReports } from '../api'
import useFetch from '../useFetch'
import { categories, categoryKeys } from '../categories'
import { statuses } from '../statuses'
import CategoryChip from '../components/CategoryChip'
import chipStyles from '../components/CategoryChip.module.css'
import ReportCard from '../components/ReportCard'
import { ReportsSkeleton } from '../components/Skeleton'
import StatsStrip from '../components/StatsStrip'
import { neighborhoods } from '../neighborhoods'
import styles from './HomePage.module.css'

const CityMap = lazy(() => import('../components/CityMap'))

const statusFilters = { '': { label: 'All', tone: 'light' }, ...statuses }

function searchText(text: string) {
  // Unlike č or ć, đ does not split into a letter and a mark.
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'dj')
}

// Prefer exact names, then a prefix of a word in the name ("ilid", "polje").
function findPlace(query: string) {
  if (query.length < 3) return null
  const names = Object.keys(neighborhoods)
  const name = names.find(item => searchText(item) === query) ??
    names.find(item => searchText(item).startsWith(query) ||
      searchText(item).split(' ').some(word => word.startsWith(query)))
  return name ? { name, ...neighborhoods[name] } : null
}

function filterReports(reports: PublicReport[], query: string, category: Category | null, status: string, sort: string) {
  const searchResults = reports.filter(report => {
    if (!query) return true
    const fields = [report.title, report.description, report.neighborhood]
    return fields.some(field => searchText(field).includes(query))
  })
  // The status tabs count all reports in the category, including hidden statuses.
  const categoryReports = searchResults.filter(report => !category || report.category === category)
  const visible = categoryReports.filter(report => !status || report.status === status)
  // The API sends newest first, which also breaks ties on support.
  if (sort === 'support') visible.sort((a, b) => b.supporters - a.supporters)
  return { searchResults, categoryReports, visible }
}

export default function HomePage() {
  const { t, locale, language } = useLanguage()
  const { loading: checkingSession } = useAuth()
  const { data, error, loading, setData } = useFetch(checkingSession ? null : getReports, language)
  const [category, setCategory] = useState<Category | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('newest')
  const [heatmap, setHeatmap] = useState(false)
  const [selected, setSelected] = useState<PublicReport | null>(null)
  const [openCode, setOpenCode] = useState<string | null>(null)
  // Clearing a failed search removes the button that had focus.
  const searchInput = useRef<HTMLInputElement>(null)

  // Keep support counts when category filters unmount and restore cards.
  function updateSupport(code: string, support: Support) {
    setData(current => current && ({
      ...current,
      reports: current.reports.map((report) => report.code === code ? { ...report, ...support } : report),
    }))
  }

  const query = searchText(search.trim())
  const place = findPlace(query)
  const { searchResults, categoryReports, visible } = filterReports(
    data?.reports ?? [], query, category, status, sort,
  )

  // A new filter must not move the camera to an old selection or keep a hidden report open.
  function closeReport() {
    setSelected(null)
    setOpenCode(null)
  }

  function filterBy(key: Category) {
    setCategory(category === key ? null : key)
    closeReport()
  }

  function clearFilters() {
    setCategory(null)
    setSearch('')
    setStatus('')
    closeReport()
    searchInput.current?.focus()
  }

  function showOnMap(report: PublicReport) {
    // Selecting the same card again should move the camera to it again.
    setHeatmap(false)
    setSelected({ ...report })
    setOpenCode(report.code)
    document.getElementById('report-map')?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className={styles.dashboard}>
      <div className={styles.mapColumn}>
        <div className={styles.intro}>
          <h1 className={styles.title}>
            {t('Report it.')} <span className={styles.tagline}>{t('Track it. Fix it together.')}</span>
          </h1>
          <div className={styles.categories} role="group" aria-label={t('Filter reports by category. Select again to show all.')}>
            {categoryKeys.map(key => (
              <CategoryChip
                key={key}
                category={categories[key]}
                active={category === key}
                onClick={() => filterBy(key)}
              />
            ))}
          </div>
          {data && <StatsStrip stats={data.stats} />}
        </div>
        <a href="#report-search" className="visually-hidden">{t('Skip map to recent reports')}</a>
        <section className={styles.mapRegion} aria-label={t('Sarajevo report map')} id="report-map">
          <Suspense fallback={<p role="status">{t('Loading map…')}</p>}>
            <CityMap heatmap={heatmap} setHeatmap={enabled => {
                if (enabled) closeReport()
                setHeatmap(enabled)
              }} reports={visible} category={category} selected={selected}
              focused={Boolean(query || status)} place={place}
              openCode={openCode} onOpen={setOpenCode} onSupportChange={updateSupport} />
          </Suspense>
        </section>
      </div>
      <section className={`glass ${styles.reports}`} aria-labelledby="recent">
        <div className={styles.filters}>
          <label className={styles.search}>
            <span className={styles.label}>{t('Search reports')}</span>
            <input
              id="report-search"
              ref={searchInput}
              type="search"
              className="form-input"
              placeholder={t('Street, neighbourhood or problem')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                closeReport()
              }}
            />
          </label>
          <div className={styles.statuses} role="group" aria-label={t('Filter by status')}>
            {Object.entries(statusFilters).map(([key, item]) => {
              const all = key === ''
              const count = all ? categoryReports.length : categoryReports.filter((report) => report.status === key).length
              return (
                <button
                  key={key}
                  type="button"
                  className={chipStyles.chip}
                  data-tone={item.tone}
                  aria-pressed={status === key}
                  onClick={() => {
                    setStatus(key)
                    closeReport()
                  }}
                >
                  <span className={styles.statusLabel}>{t(item.label)}</span>
                  {data && <span className={styles.count}>({count.toLocaleString(locale)})</span>}
                </button>
              )
            })}
          </div>
          {(category || query || status) && visible.length > 0 && (
            <button type="button" className="text-link" onClick={clearFilters}>{t('Clear filters')}</button>
          )}
          <label className={styles.sort}>
            <span className={styles.label}>{t('Sort by')}</span>
            <select className={`form-input ${styles.sortOrder}`} value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">{t('Newest first')}</option>
              <option value="support">{t('Most supported')}</option>
            </select>
          </label>
        </div>
        <h2 id="recent" tabIndex={-1} className={`section-title ${styles.recent}`}>
          {t('Recent reports')}
        </h2>
        {error && <p className={`error-box ${styles.error}`} role="alert">{t(error)}</p>}
        {loading && <ReportsSkeleton className={styles.list} label={t('Loading reports…')} />}
        <p className="visually-hidden" role="status" aria-live="polite">
          {data && (visible.length === 1
            ? t('1 report shown')
            : t('{count} reports shown', { count: visible.length.toLocaleString(locale) }))}
        </p>
        {data && !visible.length && (
          <div className={styles.empty}>
            <p>{place && !searchResults.length ? t('No reports in {place} yet.', { place: place.name }) : t('No reports match.')}</p>
            <button type="button" className="secondary" onClick={clearFilters}>{t('Clear filters')}</button>
          </div>
        )}
        <ul key={[category, status, sort, query].join(':')} className={styles.list}>
          {visible.map((report) => (
            <ReportCard key={report.id} report={report} onShowMap={() => showOnMap(report)} onSupportChange={updateSupport} />
          ))}
        </ul>
      </section>
    </div>
  )
}
