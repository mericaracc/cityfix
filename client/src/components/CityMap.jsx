import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { categories } from '../categories'
import StatusChip from './StatusChip'

const sarajevo = [43.8563, 18.4131]
const startZoom = 13

// Only our own SVG paths go into Leaflet's HTML. Report text stays in React.
// The hollow pin marks a location before a category has been selected.
export const icons = {
  location: L.divIcon({
    className: 'city-pin text-coral',
    iconSize: [38, 46],
    iconAnchor: [19, 46],
    html: '<span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg></span>',
  }),
}
for (const [key, category] of Object.entries(categories)) {
  icons[key] = L.divIcon({
    className: 'city-pin ' + category.color,
    iconSize: [38, 46],
    iconAnchor: [19, 46],
    popupAnchor: [0, -42],
    html: `<span><svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="${category.glyph}" />
    </svg></span>`,
  })
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function ReportPin({ report, selected }) {
  const map = useMap()
  const marker = useRef(null)
  const { lat, lng, title, category, status } = report

  useEffect(() => {
    if (!selected) return
    const open = () => marker.current?.openPopup()
    map.closePopup()
    map.stop()
    map.once('moveend', open)
    map.flyTo([lat, lng], 16, { animate: !reducedMotion(), duration: 0.65 })
    return () => {
      map.off('moveend', open)
    }
  }, [selected, map, lat, lng])

  return (
    <Marker
      ref={marker}
      position={[lat, lng]}
      icon={icons[category]}
      title={categories[category].label + ' — ' + title}
      riseOnHover
    >
      <Popup maxWidth={210}>
        <div className="mb-3 text-base font-semibold [overflow-wrap:anywhere]">{title}</div>
        <StatusChip status={status} />
      </Popup>
    </Marker>
  )
}

function MapControls({ category }) {
  const map = useMap()

  // A category change should not strand the map at a previous card's close-up.
  useEffect(() => {
    map.closePopup()
    map.setView(sarajevo, startZoom, { animate: false })
  }, [map, category])

  function reset() {
    map.closePopup()
    map.setView(sarajevo, startZoom, { animate: !reducedMotion() })
  }

  return (
    <button className="map-reset" onClick={reset} aria-label="Recenter on Sarajevo" title="Recenter on Sarajevo">
      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 1v6m0 10v6M1 12h6m10 0h6" />
      </svg>
    </button>
  )
}

function ResizeMap() {
  const map = useMap()
  useEffect(() => {
    // Resizing the reports column or wrapping the header can resize only the map.
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  return null
}

// The dashboard, location picker and report detail share the same dark tiles.
export function BaseMap({ center = sarajevo, zoom = startZoom, fallback, children }) {
  const [tileError, setTileError] = useState(false)
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-full w-full"
      zoomAnimation={!reducedMotion()}
      fadeAnimation={!reducedMotion()}
      inertia={!reducedMotion()}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        eventHandlers={{
          tileerror: () => setTileError(true),
          tileload: () => setTileError(false),
        }}
      />
      <ResizeMap />
      {tileError && (
        <p className="absolute bottom-12 left-1/4 right-3 pointer-events-none z-[500] rounded-xl bg-night p-3 text-sm" role="alert">
          Map tiles unavailable. {fallback}
        </p>
      )}
      {children}
    </MapContainer>
  )
}

export function ReportMap({ report }) {
  return (
    <BaseMap center={[report.lat, report.lng]} zoom={16} fallback={report.neighborhood}>
      <ReportPin report={report} />
    </BaseMap>
  )
}

export default function CityMap({ reports, category, selected }) {
  return (
    <BaseMap fallback="See Recent reports for locations.">
      <MapControls category={category} />
      {reports.map((report) => (
        <ReportPin key={report.id} report={report} selected={selected?.id === report.id ? selected : null} />
      ))}
    </BaseMap>
  )
}
