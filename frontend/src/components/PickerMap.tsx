import { useEffect } from 'react'
import { Marker, type Map, type MapMouseEvent } from 'maplibre-gl'
import { useT } from '../i18n/useLanguage'
import BaseMap from '../map/BaseMap'
import { homeView } from '../map/view'
import { createPin } from '../map/pins'
import type { Category, Point } from '../types'

// Only the map part of the report form. If the map cannot start, BaseMap shows a
// message and the neighborhood select and "Use my location" still work.
const pickerView = { center: homeView.center, zoom: 13, pitch: 0, maxPitch: 0 }

type PickerMapProps = {
  pin: Point | null
  category: Category | ''
  placePin: (point: Point) => void
}

function DraggablePin({ map, pin, category, placePin }: PickerMapProps & { map: Map }) {
  const t = useT()

  useEffect(() => {
    const drop = ({ lngLat }: MapMouseEvent) => placePin(lngLat)
    map.on('click', drop)
    return () => { map.off('click', drop) }
  }, [map, placePin])

  useEffect(() => {
    if (pin) map.jumpTo({ center: pin, zoom: Math.max(15, map.getZoom()) })
  }, [map, pin])

  useEffect(() => {
    if (!pin) return
    const element = createPin(category, t)
    element.addEventListener('click', (event) => {
      // Recenter on the chosen point without dropping a new pin under the icon.
      event.stopPropagation()
      map.jumpTo({ center: pin })
    })
    const marker = new Marker({ element, draggable: true, anchor: 'bottom' })
      .setLngLat(pin).addTo(map)
    marker.on('dragend', () => placePin(marker.getLngLat()))
    return () => { marker.remove() }
  }, [map, pin, category, t, placePin])

  return null
}

export default function PickerMap({ pin, category, placePin }: PickerMapProps) {
  const t = useT()
  return (
    <BaseMap view={pickerView} fallback={t('Map unavailable — choose a neighborhood below.')}>
      {(map) => <DraggablePin map={map} pin={pin} category={category} placePin={placePin} />}
    </BaseMap>
  )
}
