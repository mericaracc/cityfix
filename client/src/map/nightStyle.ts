import type { ExpressionSpecification, Map } from 'maplibre-gl'

// OpenFreeMap supplies the street geometry. Change its colors before adding reports.
export function applyNightStyle(map: Map) {
  function paint(id: string, property: Parameters<Map['setPaintProperty']>[1], value: string | number) {
    if (map.getLayer(id)) map.setPaintProperty(id, property, value)
  }

  paint('background', 'background-color', '#0B1220')
  paint('water', 'fill-color', '#0C3446')
  paint('waterway', 'line-color', '#22D3EE')
  paint('waterway', 'line-opacity', 0.45)
  for (const id of ['landuse_residential', 'landcover_wood', 'landuse_park']) {
    paint(id, 'fill-color', '#0F1A2C')
  }
  for (const layer of map.getStyle().layers) {
    if (layer.type === 'line' && layer['source-layer'] === 'transportation') {
      const major = layer.id.includes('motorway') || layer.id.includes('major')
      paint(layer.id, 'line-color', major ? '#3A5078' : '#233452')
    }
    if (layer.type === 'symbol') {
      paint(layer.id, 'text-color', '#8FA3BF')
      paint(layer.id, 'text-halo-color', '#0B1220')
    }
  }

  // Keep labels above the buildings. Use 8 metres where the height is missing.
  if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', 'none')
  const height: ExpressionSpecification = ['coalesce', ['get', 'render_height'], 8]
  map.addLayer({
    id: 'buildings-3d', type: 'fill-extrusion', source: 'openmaptiles',
    'source-layer': 'building', minzoom: 13,
    paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], height, 0, '#17243C', 40, '#2A3D63'],
      'fill-extrusion-opacity': 0.9,
      'fill-extrusion-height': height,
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
    },
  }, map.getLayer('water_name') ? 'water_name' : undefined)
}
