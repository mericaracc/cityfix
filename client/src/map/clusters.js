import { moveMap } from './BaseMap'
import { addReportPin } from './pins'

function reportsToGeoJSON(reports) {
  return {
    type: 'FeatureCollection',
    features: reports.map(({ id, lng, lat }) => ({
      type: 'Feature', properties: { id },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    })),
  }
}

export function addReportLayers(map) {
  map.addSource('reports', {
    type: 'geojson', data: reportsToGeoJSON([]),
    cluster: true, clusterRadius: 42, clusterMaxZoom: 14,
  })
  const bubbles = { source: 'reports', filter: ['has', 'point_count'] }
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
    moveMap(map, { center: features[0].geometry.coordinates, zoom: map.getZoom() + 1.5 })
  })
  map.on('mouseenter', 'cluster', () => { map.getCanvas().style.cursor = 'pointer' })
  map.on('mouseleave', 'cluster', () => { map.getCanvas().style.cursor = '' })
}

export function syncReports(map, popup, reports, t) {
  map.getSource('reports').setData(reportsToGeoJSON(reports))
  return syncMarkers(map, popup, reports, t)
}

function visibleReports(map, byId) {
  // Tiles can overlap, so keep just one entry per unclustered report.
  const visible = new Map()
  const { clientWidth, clientHeight } = map.getContainer()
  for (const { properties } of map.querySourceFeatures('reports')) {
    const { cluster, id } = properties
    if (cluster || !byId.has(id)) continue
    const report = byId.get(id)
    const { x, y } = map.project(report)
    // Offscreen buttons should not end up in the keyboard tab order.
    if (x < 0 || y < 0 || x > clientWidth || y > clientHeight) continue
    visible.set(id, report)
  }
  return visible
}

function syncMarkers(map, popup, reports, t) {
  const byId = new Map(reports.map((report) => [report.id, report]))
  const markers = new Map()

  function renderPins() {
    if (!map.isSourceLoaded('reports')) return
    const visible = visibleReports(map, byId)
    for (const [id, report] of visible) {
      if (!markers.has(id)) markers.set(id, addReportPin(map, popup, report, t, true))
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
