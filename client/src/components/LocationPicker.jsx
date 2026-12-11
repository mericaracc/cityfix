import { useT } from '../i18n/LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { Marker } from 'maplibre-gl'
import { insideSarajevo, neighborhoods } from '../neighborhoods'
import BaseMap, { homeView } from '../map/BaseMap'
import { createPin } from '../map/pins'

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

export default function LocationPicker({ pin, category, onChange, error }) {
  const t = useT()
  const [locating, setLocating] = useState(false)
  const [neighborhood, setNeighborhood] = useState('')
  const request = useRef(0)

  function placePin(point, name = '') {
    // A manual choice takes priority over a pending geolocation request.
    request.current++
    setLocating(false)
    setNeighborhood(name)
    if (!insideSarajevo(point)) {
      onChange(null, 'Pick a location inside Sarajevo')
      return
    }
    onChange({ lat: point.lat, lng: point.lng }, '')
  }

  function locate() {
    const id = ++request.current
    function fail(error) {
      if (id !== request.current) return
      setLocating(false)
      setNeighborhood('')
      onChange(null, error?.code === 1
        ? 'Location access denied. Use the map or choose a neighborhood.'
        : 'Your location is unavailable. Use the map or choose a neighborhood.')
    }

    if (!navigator.geolocation) return fail()
    // Clear any previous pin so it cannot be submitted while GPS is pending.
    setNeighborhood('')
    onChange(null, '')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (id === request.current) placePin({ lat: coords.latitude, lng: coords.longitude })
    }, fail, { timeout: 10000 })
  }

  return (
    <section className="glass min-w-0 space-y-3 p-4 sm:p-5" aria-labelledby="location-heading">
      <h2 id="location-heading" className="section-title">{t('1. Choose a location')}</h2>
      <p className="text-sm text-slate-300">{t('Click the map to drop a pin. Drag it to adjust the location.')}</p>
      <div className="isolate h-72 overflow-hidden rounded-xl border border-edge lg:h-96">
        <BaseMap view={pickerView} fallback={t('Map unavailable — choose a neighborhood below.')}>
          {(map) => <DraggablePin map={map} pin={pin} category={category} placePin={placePin} />}
        </BaseMap>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[1_1_12rem]">
          <label htmlFor="neighborhood" className="mb-1.5 block text-sm font-semibold">{t('Neighborhood')}</label>
          <select
            className="form-input"
            id="neighborhood"
            value={neighborhood}
            onChange={(event) => placePin(neighborhoods[event.target.value], event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="pin-message"
          >
            <option value="" disabled>{pin ? t('Custom location') : t('Choose a neighborhood')}</option>
            {Object.keys(neighborhoods).map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <button className="secondary" type="button" disabled={locating} onClick={locate}>
          {locating ? t('Locating…') : t('Use my location')}
        </button>
      </div>
      {error ? (
        <p id="pin-message" role="alert" className="error-box">{t(error)}</p>
      ) : (
        <p id="pin-message" role="status" className="text-sm text-muted">
          {pin ? t('Pin placed at {lat}, {lng}', { lat: pin.lat.toFixed(5), lng: pin.lng.toFixed(5) })
            : t('Choose a neighborhood to place the pin at its center.')}
        </p>
      )}
    </section>
  )
}
