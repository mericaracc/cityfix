import { useT } from '../i18n/LanguageProvider'
import { lazy, useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getReports } from '../api'
import { categories } from '../categories'
import CategoryChip from '../components/CategoryChip'
import ReportCard from '../components/ReportCard'
import StatsStrip from '../components/StatsStrip'
import MapSlot from '../map/MapSlot'

// Load the map in its own file: the list and header appear before the map code arrives.
const CityMap = lazy(() => import('../components/CityMap'))

export default function HomePage() {
  const t = useT()
  const { user, loading } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [category, setCategory] = useState(null)
  const [selected, setSelected] = useState(null)
  const mapSection = useRef(null)

  useEffect(() => {
    if (loading) return
    let active = true
    setError('')
    getReports()
      .then((result) => { if (active) setData(result) })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }, [loading, user?.id])

  // Keep support counts when category filters unmount and restore cards.
  function updateSupport(code, support) {
    setData((current) => ({
      ...current,
      reports: current.reports.map((report) => report.code === code ? { ...report, ...support } : report),
    }))
  }

  // Both views use the same filtered list. The stats describe the whole city.
  const reports = data?.reports ?? []
  const visible = category ? reports.filter((report) => report.category === category) : reports

  function filterBy(key) {
    setCategory(category === key ? null : key)
    setSelected(null)
  }

  function showOnMap(report) {
    setSelected({ id: report.id })
    mapSection.current.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="dashboard">
      <div className="flex min-w-0 flex-col">
        <div className="intro">
          <h1 className="font-extrabold leading-[1.08] tracking-[-0.035em] text-white">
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
        <a href="#recent" className="skip-link">{t('Skip map to recent reports')}</a>
        <section className="map-region" aria-label={t('Sarajevo report map')} ref={mapSection}>
          <MapSlot message={t('Map unavailable — use the list.')}>
            <CityMap reports={visible} category={category} selected={selected} />
          </MapSlot>
        </section>
      </div>
      <section className="reports glass" aria-labelledby="recent">
        <h2 id="recent" tabIndex={-1} className="section-title px-3">
          {t('Recent reports')}
        </h2>
        {error && <p className="error-box m-3" role="alert">{t(error)}</p>}
        {!data && !error && <p className="p-3" role="status">{t('Loading reports…')}</p>}
        <p className={visible.length ? 'sr-only' : 'px-3'} role="status">
          {data && !visible.length && t('No reports to show.')}
          {visible.length === 1 && t('1 report shown')}
          {visible.length > 1 && t('{count} reports shown', { count: visible.length })}
        </p>
        <ul key={category} className="report-list">
          {visible.map((report) => (
            <ReportCard key={report.id} report={report} onShowMap={() => showOnMap(report)} onSupportChange={updateSupport} />
          ))}
        </ul>
      </section>
    </div>
  )
}
