import { useT } from '../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { LngLatBounds, type Map } from 'maplibre-gl'
import type { Category, Point, PublicReport } from '../types'
import BaseMap from '../map/BaseMap'
import { homeView, moveMap } from '../map/view'
import { addReportLayers, showHeatmap, syncMarkers, syncReports } from '../map/clusters'
import { addReportPin, createPopup, openReport } from '../map/pins'
import styles from './CityMap.module.css'

// Sits in a bar above the map, not on it: a button on the map can cover a pin,
// and two touch targets on top of each other break WCAG 2.5.8 on small screens.
type MapViewControlProps = { heatmap: boolean; setHeatmap: (heatmap: boolean) => void }

function MapViewControl({ heatmap, setHeatmap }: MapViewControlProps) {
  const t = useT()

  return (
    <div className={styles.toolbar}>
      {heatmap && (
        <div className={styles.legend}>
          <div aria-hidden="true" className={styles.gradient} />
          {t('Fewer → More reports')}
        </div>
      )}
      <div role="group" aria-label={t('Map view')} className={styles.views}>
        <button type="button" className={styles.view} aria-pressed={!heatmap} onClick={() => setHeatmap(false)}>
          {t('Pins')}
        </button>
        <button type="button" className={styles.view} aria-pressed={heatmap} onClick={() => setHeatmap(true)}>
          {t('Heatmap')}
        </button>
      </div>
    </div>
  )
}

type CityMapProps = {
  reports: PublicReport[]
  category: Category | null
  selected: PublicReport | null
  // True while a search or status filter is active.
  focused: boolean
  place: (Point & { name: string }) | null
}

function HomeReports({ map, reports, category, selected, focused, place, heatmap }: CityMapProps & { map: Map; heatmap: boolean }) {
  const t = useT()
  const [popup] = useState(createPopup)
  const currentReports = useRef(reports)

  useEffect(() => {
    addReportLayers(map)
  }, [map])

  useEffect(() => {
    currentReports.current = reports
    syncReports(map, reports)
  }, [map, reports])

  useEffect(() => {
    showHeatmap(map, heatmap)
  }, [map, heatmap])

  useEffect(() => {
    // A filter or view change can hide the pin behind an open popup.
    popup.remove()
    // Unmount the HTML buttons too, so hidden pins cannot receive focus.
    if (!heatmap) return syncMarkers(map, popup, reports, t)
  }, [map, popup, reports, t, heatmap])

  // Leave the previous close-up when a category filter changes.
  useEffect(() => {
    map.stop()
    popup.remove()
    map.jumpTo(homeView)
  }, [map, popup, category])

  // A search or status filter can leave every match outside the opening view,
  // so the map looks empty. Go to a typed place, else fit the matches; go home when filters clear.
  // The id list (not the reports) is the dependency: new support counts must not move the camera.
  const ids = reports.map((report) => report.id).join()
  useEffect(() => {
    // Wait until typing pauses, so the camera does not jump to a new spot after every letter.
    const timer = setTimeout(() => {
      const matches = currentReports.current
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650
      const angle = { pitch: homeView.pitch, bearing: homeView.bearing, duration: motion }
      popup.remove()
      if (!focused) {
        map.easeTo({ ...homeView, duration: motion })
      } else if (place) {
        map.easeTo({ center: [place.lng, place.lat], zoom: 15.5, ...angle })
      } else if (matches.length) {
        const bounds = new LngLatBounds()
        for (const report of matches) bounds.extend([report.lng, report.lat])
        map.fitBounds(bounds, { padding: 80, maxZoom: 15.5, ...angle })
      }
    }, focused ? 500 : 0)
    return () => clearTimeout(timer)
  }, [map, popup, focused, ids, place])

  useEffect(() => {
    // Only a new selection should move the camera, even when support counts change.
    if (!selected) return
    const report = currentReports.current.find((item) => item.id === selected.id)
    if (!report) return
    map.stop()
    popup.remove()
    // A selected report might still be inside a bubble. Zoom beyond the
    // clustering threshold and open it directly from the list data.
    const open = () => openReport(map, popup, report, t)
    map.once('moveend', open)
    moveMap(map, { center: report, zoom: 16, duration: 650 }, true)
    return () => { map.off('moveend', open) }
  }, [map, popup, selected, t])

  function reset() {
    map.stop()
    popup.remove()
    moveMap(map, homeView)
  }

  return (
    <>
      <button type="button" className={`icon-button ${styles.recenter}`} onClick={reset}
        aria-label={t('Recenter on Sarajevo')} title={t('Recenter on Sarajevo')}>
        <svg className={styles.target} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 1v6m0 10v6M1 12h6m10 0h6" />
        </svg>
      </button>
    </>
  )
}

export default function CityMap(props: CityMapProps) {
  const t = useT()
  const [heatmap, setHeatmap] = useState(false)
  return (
    <div className={styles.map}>
      <MapViewControl heatmap={heatmap} setHeatmap={setHeatmap} />
      <div className={styles.viewport}>
        <BaseMap view={homeView} fallback={t('Map unavailable — use the list.')}>
          {(map) => <HomeReports map={map} heatmap={heatmap} {...props} />}
        </BaseMap>
      </div>
    </div>
  )
}

function TrackedPin({ map, report }: { map: Map; report: PublicReport }) {
  const t = useT()
  useEffect(() => {
    const popup = createPopup()
    map.jumpTo({ center: report })
    const marker = addReportPin(map, popup, report, t)
    return () => {
      marker.remove()
      popup.remove()
    }
  }, [map, report, t])
  return null
}

export function ReportMap({ report }: { report: PublicReport }) {
  const t = useT()
  const view = { center: report, zoom: 16, pitch: 45, scrollZoom: false }
  return (
    <BaseMap view={view} fallback={t('Map unavailable — {neighborhood}', { neighborhood: report.neighborhood })}>
      {(map) => <TrackedPin map={map} report={report} />}
    </BaseMap>
  )
}
