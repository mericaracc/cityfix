import { useLanguage } from '../i18n/LanguageProvider'
import { lazy, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getReports } from '../api'
import useFetch from '../useFetch'
import { categories } from '../categories'
import { statuses } from '../statuses'
import CategoryChip from '../components/CategoryChip'
import ReportCard from '../components/ReportCard'
import { ReportsSkeleton } from '../components/Skeleton'
import StatsStrip from '../components/StatsStrip'
import MapSlot from '../map/MapSlot'
import { neighborhoods } from '../neighborhoods'

// Load the map in its own file: the list and header appear before the map code arrives.
const CityMap = lazy(() => import('../components/CityMap'))
const statusFilters = { '': { label: 'All', text: 'text-light' }, ...statuses }

function searchText(text) {
  // Unlike č or ć, đ does not split into a letter and a mark.
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'dj')
}

export default function HomePage() {
  const { t, locale } = useLanguage()
  const { loading: checkingSession } = useAuth()
  const { data, error, loading, setData } = useFetch(checkingSession ? null : getReports, [checkingSession])
  const [category, setCategory] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('newest')
  const [selected, setSelected] = useState(null)
  const mapSection = useRef(null)
  const searchInput = useRef(null)

  // Keep support counts when category filters unmount and restore cards.
  function updateSupport(code, support) {
    setData((current) => ({
      ...current,
      reports: current.reports.map((report) => report.code === code ? { ...report, ...support } : report),
    }))
  }

  // Count each status before applying the status filter.
  const query = searchText(search.trim())
  const matches = useMemo(() => (data?.reports ?? []).filter((report) => {
    if (category && report.category !== category) return false
    return !query || [report.title, report.description, report.neighborhood]
      .some((field) => searchText(field).includes(query))
  }), [data, category, query])

  // A typed place name moves the map there even when it has no reports yet.
  // Exact names win ("stup"), then the start of a name or of one of its words ("ilid", "polje").
  const place = useMemo(() => {
    if (query.length < 3) return null
    const names = Object.keys(neighborhoods)
    const name = names.find((item) => searchText(item) === query) ??
      names.find((item) => searchText(item).startsWith(query) ||
        searchText(item).split(' ').some((word) => word.startsWith(query)))
    return name ? { name, ...neighborhoods[name] } : null
  }, [query])

  // Keep the map's reports stable when selecting a card.
  const visible = useMemo(() => {
    const list = matches.filter((report) => !status || report.status === status)
    // The API sends newest first, which also breaks ties on support.
    if (sort === 'support') list.sort((a, b) => b.supporters - a.supporters)
    return list
  }, [matches, status, sort])

  function filterBy(key) {
    setCategory(category === key ? null : key)
    setSelected(null)
  }

  function clearFilters() {
    setCategory(null)
    setSearch('')
    setStatus('')
    setSelected(null)
    searchInput.current.focus()
  }

  function showOnMap(report) {
    setSelected({ id: report.id })
    mapSection.current.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="dashboard">
      <div className="flex min-w-0 flex-col">
        <div className="intro">
          <h1 className="font-extrabold leading-[1.08] tracking-[-0.035em] text-strong">
            {t('Report it.')} <span className="block text-coral">{t('Track it. Fix it together.')}</span>
          </h1>
          <div className="filters" role="group" aria-label={t('Filter reports by category. Select again to show all.')}>
            {Object.entries(categories).map(([key, item]) => (
              <CategoryChip
                key={key}
                category={item}
                active={category === key}
                onClick={() => filterBy(key)}
              />
            ))}
          </div>
          {data && <StatsStrip stats={data.stats} />}
        </div>
        <a href="#report-search" className="skip-link">{t('Skip map to recent reports')}</a>
        <section className="map-region" aria-label={t('Sarajevo report map')} ref={mapSection}>
          <MapSlot message={t('Map unavailable — use the list.')}>
            <CityMap reports={visible} category={category} selected={selected}
              focused={Boolean(search.trim() || status)} place={place} />
          </MapSlot>
        </section>
      </div>
      <section className="reports glass" aria-labelledby="recent">
        <div className="space-y-3 px-3">
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t('Search reports')}</span>
            <input
              id="report-search"
              ref={searchInput}
              type="search"
              className="form-input placeholder:text-muted"
              placeholder={t('Street, neighbourhood or problem')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setSelected(null)
              }}
            />
          </label>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('Filter by status')}>
            {Object.entries(statusFilters).map(([key, item]) => {
              const count = key ? matches.filter((report) => report.status === key).length : matches.length
              return (
                <button
                  key={key}
                  type="button"
                  className={'category-chip text-sm sm:px-1 ' + item.text}
                  aria-pressed={status === key}
                  onClick={() => {
                    setStatus(key)
                    setSelected(null)
                  }}
                >
                  <span className="font-semibold text-strong">{t(item.label)}</span>
                  {data && <span className="tabular-nums text-strong">({count.toLocaleString(locale)})</span>}
                </button>
              )
            })}
          </div>
          <label className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{t('Sort by')}</span>
            <select className="form-input flex-1 basis-44" value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">{t('Newest first')}</option>
              <option value="support">{t('Most supported')}</option>
            </select>
          </label>
        </div>
        <h2 id="recent" tabIndex={-1} className="section-title px-3">
          {t('Recent reports')}
        </h2>
        {error && <p className="error-box m-3" role="alert">{t(error)}</p>}
        {loading && <ReportsSkeleton home label={t('Loading reports…')} />}
        <p className="sr-only" role="status" aria-live="polite">
          {data && (visible.length === 1
            ? t('1 report shown')
            : t('{count} reports shown', { count: visible.length.toLocaleString(locale) }))}
        </p>
        {data && !visible.length && (
          <div className="flex flex-wrap items-center gap-3 px-3">
            <p>{place ? t('No reports in {place} yet.', { place: place.name }) : t('No reports match.')}</p>
            <button type="button" className="secondary" onClick={clearFilters}>{t('Clear filters')}</button>
          </div>
        )}
        <ul key={[category, status, sort, query].join(':')} className="report-list">
          {visible.map((report) => (
            <ReportCard key={report.id} report={report} onShowMap={() => showOnMap(report)} onSupportChange={updateSupport} />
          ))}
        </ul>
      </section>
    </div>
  )
}
