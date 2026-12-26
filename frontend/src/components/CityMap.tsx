import { useT } from '../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import { LngLatBounds, type Map } from 'maplibre-gl'
import type { Category, Point, PublicReport, Support } from '../types'
import BaseMap from '../map/BaseMap'
import SatelliteControl from '../map/SatelliteControl'
import { homeView, moveMap } from '../map/view'
import { addReportLayers, showHeatmap, syncMarkers, syncReports } from '../map/clusters'
import { addReportPin } from '../map/pins'
import ReportPreview from './ReportPreview'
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
  // The report whose details card is open.
  openCode: string | null
  onOpen: (code: string | null) => void
  onSupportChange: (code: string, support: Support) => void
}

function showFilteredArea(map: Map, focused: boolean, place: Point | null, reports: PublicReport[]) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650
  const angle = { pitch: homeView.pitch, bearing: homeView.bearing, duration: motion }
  if (!focused || (!place && !reports.length)) {
    map.easeTo({ ...homeView, duration: motion })
  } else if (place) {
    map.easeTo({ center: [place.lng, place.lat], zoom: 15.5, ...angle })
  } else {
    const bounds = new LngLatBounds()
    for (const report of reports) bounds.extend([report.lng, report.lat])
    map.fitBounds(bounds, { padding: 80, maxZoom: 15.5, ...angle })
  }
}

function HomeReports({
  map, reports, category, selected, focused, place, openCode, onOpen, onSupportChange, heatmap,
}: CityMapProps & { map: Map; heatmap: boolean }) {
  const t = useT()
  const currentReports = useRef(reports)
  // Found in the current list, so a filter that hides the report also closes its card.
  const open = heatmap ? undefined : reports.find((report) => report.code === openCode)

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
    // Unmount the HTML buttons in heatmap view, so hidden pins cannot receive focus.
    if (!heatmap) return syncMarkers(map, reports, t, onOpen)
  }, [map, reports, t, heatmap, onOpen])

  // A search or status filter can leave every match outside the opening view,
  // so the map looks empty. Go to a typed place, else fit the matches; go home when filters clear.
  // The id list (not the reports) is the dependency: new support counts must not move the camera.
  const ids = reports.map((report) => report.id).join()
  useEffect(() => {
    if (selected) return
    // Wait until typing pauses, so the camera does not jump to a new spot after every letter.
    const timer = setTimeout(() => {
      showFilteredArea(map, focused, place, currentReports.current)
    }, focused ? 500 : 0)
    return () => clearTimeout(timer)
  }, [map, category, focused, ids, place, selected])

  useEffect(() => {
    // Only a new selection should move the camera, even when support counts change.
    if (!selected) return
    const report = currentReports.current.find((item) => item.id === selected.id)
    if (!report) return
    map.stop()
    // A selected report might still be inside a bubble. Zoom beyond the clustering threshold.
    moveMap(map, { center: report, zoom: 16, duration: 650 }, true)
  }, [map, selected])

  function reset() {
    map.stop()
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
      {open && <ReportPreview report={open} onClose={() => onOpen(null)} onSupportChange={onSupportChange} />}
    </>
  )
}

export default function CityMap({ heatmap, setHeatmap, ...props }: CityMapProps & MapViewControlProps) {
  const t = useT()
  // The localized MapLibre instance is replaced when language or theme changes.
  const [satellite, setSatellite] = useState(false)
  return (
    <div className={styles.map}>
      <MapViewControl heatmap={heatmap} setHeatmap={setHeatmap} />
      <div className={styles.viewport}>
        <BaseMap view={homeView} fallback={t('Map unavailable — use the list.')}>
          {(map) => <>
            <HomeReports map={map} heatmap={heatmap} {...props} />
            <SatelliteControl map={map} active={satellite} setActive={setSatellite} />
          </>}
        </BaseMap>
      </div>
    </div>
  )
}

function TrackedPin({ map, report, onSupportChange }: {
  map: Map; report: PublicReport; onSupportChange: CityMapProps['onSupportChange']
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const marker = addReportPin(map, report, t, () => setOpen(true))
    const close = () => setOpen(false)
    map.on('click', close)
    return () => {
      marker.remove()
      map.off('click', close)
    }
  }, [map, report, t])
  return open ? <ReportPreview report={report} onClose={() => setOpen(false)}
    onSupportChange={onSupportChange} /> : null
}

export function ReportMap({ report, onSupportChange }: {
  report: PublicReport; onSupportChange: CityMapProps['onSupportChange']
}) {
  const t = useT()
  const view = { center: report, zoom: 16, pitch: 45, scrollZoom: false }
  return (
    <BaseMap view={view} fallback={t('Map unavailable — {neighborhood}', { neighborhood: report.neighborhood })}>
      {(map) => <TrackedPin map={map} report={report} onSupportChange={onSupportChange} />}
    </BaseMap>
  )
}
