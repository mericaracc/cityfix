import type { AnimationOptions, JumpToOptions, Map, MapOptions } from 'maplibre-gl'

// Kept apart from BaseMap.tsx: a component file should only export components.
export type MapView = Pick<MapOptions, 'center' | 'zoom' | 'pitch' | 'maxPitch' | 'bearing' | 'scrollZoom'>

export const homeView: MapView = { center: [18.412, 43.8565], zoom: 14.3, pitch: 58, bearing: -20 }

export function moveMap(map: Map, view: JumpToOptions & AnimationOptions, fly = false) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) map.jumpTo(view)
  else if (fly) map.flyTo(view)
  else map.easeTo(view)
}
