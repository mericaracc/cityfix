import type { ExpressionSpecification, Map } from 'maplibre-gl'

export type MapTheme = 'dark' | 'light'

// OpenFreeMap has a light style (Positron) and a dark one made from it, with the same layers.
export function styleUrl(theme: MapTheme) {
  return 'https://tiles.openfreemap.org/styles/' + (theme === 'light' ? 'positron' : 'dark')
}

// Runs once the street style has loaded, before reports are added.
export function applyMapStyle(map: Map, theme: MapTheme) {
  if (theme === 'dark') paintNight(map)
  // Light grey blocks on the light map, blue-grey ones on the night map: taller buildings are darker or lighter.
  addBuildings(map, theme === 'light' ? ['#E4E8EF', '#C3CCDA'] : ['#17243C', '#2A3D63'])
}

// Night colours for the dark style: deep blue ground, cyan river, muted labels.
function paintNight(map: Map) {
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

}

function addBuildings(map: Map, [low, high]: [string, string]) {
  // Replace the flat buildings with 3D ones. Use 8 metres where the height is missing.
  if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', 'none')
  const height: ExpressionSpecification = ['coalesce', ['get', 'render_height'], 8]
  // Insert the buildings below the first label layer, so street and place names stay readable.
  const firstLabel = map.getStyle().layers.find((layer) => layer.type === 'symbol')?.id
  map.addLayer({
    id: 'buildings-3d', type: 'fill-extrusion', source: 'openmaptiles',
    'source-layer': 'building', minzoom: 13,
    paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], height, 0, low, 40, high],
      'fill-extrusion-opacity': 0.9,
      'fill-extrusion-height': height,
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
    },
  }, firstLabel)
}
