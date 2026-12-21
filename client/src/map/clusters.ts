import type { FeatureCollection, Point as GeoPoint } from 'geojson'
import type { FilterSpecification, GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl'
import type { Translate } from '../i18n/useLanguage'
import type { PublicReport } from '../types'
import { moveMap } from './view'
import { addReportPin } from './pins'

function reportsToGeoJSON(reports: PublicReport[]): FeatureCollection<GeoPoint> {
  return {
    type: 'FeatureCollection',
    features: reports.map(({ id, lng, lat, supporters = 0 }) => ({
      type: 'Feature', properties: { id, weight: Math.min(5, 1 + supporters / 10) },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    })),
  }
}

export function addReportLayers(map: MapLibreMap) {
  map.addSource('reports', {
    type: 'geojson', data: reportsToGeoJSON([]),
    // The home view opens at zoom 14.3. Clustering up to 15 merges pins that would
    // overlap there, so every pin stays a separate touch target (WCAG 2.5.8).
    cluster: true, clusterRadius: 42, clusterMaxZoom: 15,
  })
  // Density needs each report at its own location, even at city-wide zoom.
  map.addSource('report-density', { type: 'geojson', data: reportsToGeoJSON([]), cluster: false })
  map.addLayer({
    id: 'report-heatmap', source: 'report-density', type: 'heatmap',
    layout: { visibility: 'none' },
    paint: {
      'heatmap-weight': ['get', 'weight'],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 10, 18, 14, 46, 18, 90],
      'heatmap-color': [
        'interpolate', ['linear'], ['heatmap-density'],
        0, 'rgba(34, 211, 238, 0)', 0.25, '#22D3EE', 0.6, '#A3E635', 1, '#FF5A5F',
      ],
      'heatmap-opacity': 0.85,
    },
  })

  const bubbles: { source: string; filter: FilterSpecification } = { source: 'reports', filter: ['has', 'point_count'] }
  map.addLayer({
    ...bubbles, id: 'cluster-glow', type: 'circle',
    paint: { 'circle-color': '#FF5A5F', 'circle-radius': 26, 'circle-blur': 0.9, 'circle-opacity': 0.45 },
  })
  map.addLayer({
    ...bubbles, id: 'cluster', type: 'circle',
    paint: {
      'circle-color': '#111A2E', 'circle-radius': 16,
      'circle-stroke-width': 2, 'circle-stroke-color': '#FF5A5F',
    },
  })
  map.addLayer({
    ...bubbles, id: 'cluster-count', type: 'symbol',
    layout: {
      'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'],
      'text-size': 13, 'text-allow-overlap': true,
    },
    paint: { 'text-color': '#FFFFFF' },
  })

  map.on('click', 'cluster', ({ features }) => {
    const geometry = features?.[0]?.geometry
    if (geometry?.type !== 'Point') return
    moveMap(map, { center: geometry.coordinates as [number, number], zoom: map.getZoom() + 1.5 })
  })
  map.on('mouseenter', 'cluster', () => { map.getCanvas().style.cursor = 'pointer' })
  map.on('mouseleave', 'cluster', () => { map.getCanvas().style.cursor = '' })
}

export function syncReports(map: MapLibreMap, reports: PublicReport[]) {
  const data = reportsToGeoJSON(reports)
  map.getSource<GeoJSONSource>('reports')?.setData(data)
  map.getSource<GeoJSONSource>('report-density')?.setData(data)
}

export function showHeatmap(map: MapLibreMap, visible: boolean) {
  for (const layer of ['cluster-glow', 'cluster', 'cluster-count']) {
    map.setLayoutProperty(layer, 'visibility', visible ? 'none' : 'visible')
  }
  map.setLayoutProperty('report-heatmap', 'visibility', visible ? 'visible' : 'none')
}

function visibleReports(map: MapLibreMap, byId: Map<string, PublicReport>) {
  // Tiles can overlap, so keep just one entry per unclustered report.
  const visible = new Map<string, PublicReport>()
  const { clientWidth, clientHeight } = map.getContainer()
  for (const { properties } of map.querySourceFeatures('reports')) {
    const { cluster, id } = properties
    if (cluster || !byId.has(id)) continue
    const report = byId.get(id)
    if (!report) continue
    const { x, y } = map.project(report)
    // A 38 × 46 pin is anchored at its bottom centre. Only expose it when
    // at least 24 × 24 pixels remain clickable inside the map viewport.
    if (x < 5 || x > clientWidth - 5 || y < 24 || y > clientHeight) continue
    visible.set(id, report)
  }
  return visible
}

export function syncMarkers(map: MapLibreMap, reports: PublicReport[], t: Translate, onOpen: (code: string) => void) {
  const byId = new Map(reports.map((report) => [report.id, report]))
  const markers = new Map<string, Marker>()

  function renderPins() {
    if (!map.isSourceLoaded('reports')) return
    const visible = visibleReports(map, byId)
    for (const [id, report] of visible) {
      if (!markers.has(id)) markers.set(id, addReportPin(map, report, t, () => onOpen(report.code), true))
    }
    for (const [id, marker] of markers) {
      if (!visible.has(id)) {
        marker.remove()
        markers.delete(id)
      }
    }
  }

  map.on('render', renderPins)
  return () => {
    map.off('render', renderPins)
    for (const marker of markers.values()) marker.remove()
  }
}
