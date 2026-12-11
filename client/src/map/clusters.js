import { moveMap } from './BaseMap'
import { addReportPin } from './pins'

export function addReportLayers(map) {
  map.addSource('reports', {
    type: 'geojson', data: { type: 'FeatureCollection', features: [] },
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
  const byId = new Map(reports.map((report) => [report.id, report]))
  const markers = new Map()
  map.getSource('reports').setData({
    type: 'FeatureCollection',
    features: reports.map(({ id, lng, lat }) => ({
      type: 'Feature', properties: { id },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    })),
  })

  // Zoom changes which points belong to clusters. Tiles can overlap, so keep
  // just one button per visible report and reuse it across frames.
  function renderPins() {
    if (!map.isSourceLoaded('reports')) return
    const visible = new Set()
    const { clientWidth, clientHeight } = map.getContainer()
    for (const feature of map.querySourceFeatures('reports')) {
      const { cluster, id } = feature.properties
      if (cluster || !byId.has(id)) continue
      const report = byId.get(id)
      const { x, y } = map.project(report)
      // Offscreen buttons should not end up in the keyboard tab order.
      if (x < 0 || y < 0 || x > clientWidth || y > clientHeight) continue
      visible.add(id)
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
