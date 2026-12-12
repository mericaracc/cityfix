import { useEffect, useRef } from 'react'
import { Marker } from 'maplibre-gl'
import { useT } from '../i18n/LanguageProvider'
import BaseMap, { homeView } from '../map/BaseMap'
import { createPin } from '../map/pins'

// Only the map part of the report form. It is loaded as its own file, so the
// neighborhood select and "Use my location" work even if the map never loads.
const pickerView = { center: homeView.center, zoom: 13, pitch: 0, maxPitch: 0 }

function DraggablePin({ map, pin, category, placePin }) {
  const t = useT()
  // The form can re-render while someone drags. Keep the marker and use the
  // latest callback when the drag ends.
  const place = useRef(placePin)
  useEffect(() => { place.current = placePin }, [placePin])

  useEffect(() => {
    const drop = ({ lngLat }) => place.current(lngLat)
    map.on('click', drop)
    return () => { map.off('click', drop) }
  }, [map])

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
    marker.on('dragend', () => place.current(marker.getLngLat()))
    return () => { marker.remove() }
  }, [map, pin, category, t])

  return null
}

export default function PickerMap({ pin, category, placePin }) {
  const t = useT()
  return (
    <BaseMap view={pickerView} fallback={t('Map unavailable — choose a neighborhood below.')}>
      {(map) => <DraggablePin map={map} pin={pin} category={category} placePin={placePin} />}
    </BaseMap>
  )
}
