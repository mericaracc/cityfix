import { useEffect, useRef, useState } from 'react'
import BaseMap, { homeView, moveMap } from '../map/BaseMap'
import { addReportLayers, syncReports } from '../map/clusters'
import { addReportPin, createPopup, openReport } from '../map/pins'

function HomeReports({ map, reports, category, selected }) {
  const [popup] = useState(createPopup)
  const currentReports = useRef(reports)

  useEffect(() => {
    addReportLayers(map)
  }, [map])

  useEffect(() => {
    currentReports.current = reports
    return syncReports(map, popup, reports)
  }, [map, popup, reports])

  // Leave the previous close-up when a category filter changes.
  useEffect(() => {
    map.stop()
    popup.remove()
    map.jumpTo(homeView)
  }, [map, popup, category])

  useEffect(() => {
    // Only a new selection should move the camera, even when support counts change.
    if (!selected) return
    const report = currentReports.current.find((item) => item.id === selected.id)
    if (!report) return
    map.stop()
    popup.remove()
    // A selected report might still be inside a bubble. Zoom beyond the
    // clustering threshold and open it directly from the list data.
    const open = () => openReport(map, popup, report)
    map.once('moveend', open)
    moveMap(map, { center: report, zoom: 16, duration: 650 }, true)
    return () => { map.off('moveend', open) }
  }, [map, popup, selected])

  function reset() {
    map.stop()
    popup.remove()
    moveMap(map, homeView)
  }

  return (
    <button type="button" className="map-reset" onClick={reset} aria-label="Recenter on Sarajevo" title="Recenter on Sarajevo">
      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 1v6m0 10v6M1 12h6m10 0h6" />
      </svg>
    </button>
  )
}

export default function CityMap(props) {
  return (
    <BaseMap view={homeView} fallback="use the list.">
      {(map) => <HomeReports map={map} {...props} />}
    </BaseMap>
  )
}

function TrackedPin({ map, report }) {
  useEffect(() => {
    const popup = createPopup()
    map.jumpTo({ center: report })
    const marker = addReportPin(map, popup, report)
    return () => {
      marker.remove()
      popup.remove()
    }
  }, [map, report])
  return null
}

export function ReportMap({ report }) {
  const view = { center: report, zoom: 16, pitch: 45, scrollZoom: false }
  return (
    <BaseMap view={view} fallback={report.neighborhood}>
      {(map) => <TrackedPin map={map} report={report} />}
    </BaseMap>
  )
}
