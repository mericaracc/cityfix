
import type { Category, PublicReport, Support, WeatherData } from '../types'
import { useLanguage } from '../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getReports, getWeather } from '../api'
import useFetch from '../useFetch'
import { categories, categoryKeys } from '../categories'
import { statuses } from '../statuses'
import CategoryChip from '../components/CategoryChip'
import chipStyles from '../components/CategoryChip.module.css'
import ReportCard from '../components/ReportCard'
import { ReportsSkeleton } from '../components/Skeleton'
import StatsStrip from '../components/StatsStrip'
import CityMap from '../components/CityMap'
import { neighborhoods } from '../neighborhoods'
import styles from './HomePage.module.css'

const statusFilters = { '': { label: 'All', tone: 'light' }, ...statuses }

function searchText(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('Ä‘', 'dj')
}

function findPlace(query: string) {
  if (query.length < 3) return null
  const names = Object.keys(neighborhoods)
  const name = names.find(item => searchText(item) === query) ??
    names.find(item => searchText(item).startsWith(query) ||
      searchText(item).split(' ').some(word => word.startsWith(query)))
  return name ? { name, ...neighborhoods[name] } : null
}

export default function HomePage() {
  const { t, locale } = useLanguage()
  const { loading: checkingSession } = useAuth()
  const { data, error, loading, setData } = useFetch(checkingSession ? null : getReports, [checkingSession])

  const [category, setCategory] = useState<Category | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('newest')
  const [selected, setSelected] = useState<PublicReport | null>(null)
  const [openCode, setOpenCode] = useState<string | null>(null)
  const searchInput = useRef<HTMLInputElement>(null)

  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [weatherError, setWeatherError] = useState(false)

  useEffect(() => {
    getWeather()
      .then(result => setWeather(result))
      .catch(() => setWeatherError(true))
  }, [])

  function updateSupport(code: string, support: Support) {
    setData(current => current && ({
      ...current,
      reports: current.reports.map((report) => report.code === code ? { ...report, ...support } : report),
    }))
  }

  const query = searchText(search.trim())
  const found = (data?.reports ?? []).filter((report) => !query ||
    [report.title, report.description, report.neighborhood].some((field) => searchText(field).includes(query)))

  const matches = found.filter((report) => !category || report.category === category)
  const place = findPlace(query)
  const visible = matches.filter(report => !status || report.status === status)

  if (sort === 'support') visible.sort((a, b) => b.supporters - a.supporters)

  const icyReports = (data?.reports ?? []).filter(
    report => report.category === 'icy_roads' && report.status !== 'fixed'
  )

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

          <section className={styles.weather} aria-label={t('Weather in Sarajevo')}>
            <div className={styles.weatherHeading}>
              <h2>{t('Weather in Sarajevo')}</h2>
              <span>{t('Current conditions')}</span>
            </div>

            {weather && (
              <>
                <div className={styles.weatherMain}>
                  <strong>{weather.current.temperature}°C</strong>
                  <span>{t('Feels like')} {weather.current.feelsLike}°C</span>
                </div>

                <div className={styles.weatherDetails}>
                  <span>{t('Precipitation')}: {weather.current.precipitation} mm</span>
                  <span>{t('Snowfall')}: {weather.current.snowfall} cm</span>
                  <span>{t('Wind')}: {weather.current.windSpeed} km/h</span>
                  <span>{t('Humidity')}: {weather.current.humidity}%</span>
                </div>

                <div className={styles.icyRisk} data-risk={weather.icyRisk}>
                  {weather.icyRisk
                    ? t('Weather conditions may increase icy road risk.')
                    : t('No significant icy road risk estimated from current weather.')}
                </div>
              </>
            )}

            {!weather && !weatherError && (
              <p>{t('Loading weather information...')}</p>
            )}

            {weatherError && (
              <p className={styles.weatherError}>{t('Weather information is currently unavailable.')}</p>
            )}

            <div className={styles.icyReports}>
              <strong>{t('Citizen reports')}: {icyReports.length}</strong>
              <span>{t('Unfixed icy road reports in Sarajevo')}</span>
            </div>

            <p className={styles.weatherNote}>
              {t('Weather risk is an estimate. Citizen reports show reported road conditions.')}
            </p>
          </section>
        </div>

        <a href="#report-search" className="visually-hidden">{t('Skip map to recent reports')}</a>

        <section className={styles.mapRegion} aria-label={t('Sarajevo report map')} id="report-map">
          <CityMap
            reports={visible}
            category={category}
            selected={selected}
            focused={Boolean(query || status)}
            place={place}
            openCode={openCode}
            onOpen={setOpenCode}
            onSupportChange={updateSupport}
          />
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
              const count = all ? found.length : matches.filter((report) => report.status === key).length

              return (
                <button
                  key={key}
                  type="button"
                  className={chipStyles.chip}
                  data-tone={item.tone}
                  aria-pressed={all ? !category && !status : status === key}
                  onClick={() => {
                    if (all) setCategory(null)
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
            <p>{place ? t('No reports in {place} yet.', { place: place.name }) : t('No reports match.')}</p>
            <button type="button" className="secondary" onClick={clearFilters}>{t('Clear filters')}</button>
          </div>
        )}

        <ul key={[category, status, sort, query].join(':')} className={styles.list}>
          {visible.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              onShowMap={() => showOnMap(report)}
              onSupportChange={updateSupport}
            />
          ))}
        </ul>
      </section>
    </div>
  )
}
