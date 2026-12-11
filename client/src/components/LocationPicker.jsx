import { useEffect, useRef, useState } from 'react'
import { Marker, useMapEvents } from 'react-leaflet'
import { insideSarajevo, neighborhoods } from '../neighborhoods'
import { BaseMap, icons } from './CityMap'

function DraggablePin({ pin, category, placePin }) {
  const map = useMapEvents({
    click: ({ latlng }) => placePin(latlng),
  })

  useEffect(() => {
    if (pin) map.setView(pin, Math.max(15, map.getZoom()), { animate: false })
  }, [map, pin])

  if (!pin) return null
  return (
    <Marker
      draggable
      position={pin}
      title="Problem location"
      icon={icons[category || 'location']}
      eventHandlers={{ dragend: ({ target }) => placePin(target.getLatLng()) }}
    />
  )
}

export default function LocationPicker({ pin, category, onChange, error }) {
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
      const reason = error?.code === 1 ? 'Location access denied.' : 'Your location is unavailable.'
      onChange(null, reason + ' Use the map or choose a neighborhood.')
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
      <h2 id="location-heading" className="section-title">1. Choose a location</h2>
      <p className="text-sm text-slate-300">Click the map to drop a pin. Drag it to adjust the location.</p>
      <div className="isolate h-72 overflow-hidden rounded-xl border border-edge lg:h-96">
        <BaseMap fallback="Choose a neighborhood below.">
          <DraggablePin pin={pin} category={category} placePin={placePin} />
        </BaseMap>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[1_1_12rem]">
          <label htmlFor="neighborhood" className="mb-1.5 block text-sm font-semibold">Neighborhood</label>
          <select
            className="form-input"
            id="neighborhood"
            value={neighborhood}
            onChange={(event) => placePin(neighborhoods[event.target.value], event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="pin-message"
          >
            <option value="" disabled>{pin ? 'Custom location' : 'Choose a neighborhood'}</option>
            {Object.keys(neighborhoods).map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <button className="secondary" type="button" disabled={locating} onClick={locate}>
          {locating ? 'Locating…' : 'Use my location'}
        </button>
      </div>
      {error ? (
        <p id="pin-message" role="alert" className="error-box">{error}</p>
      ) : (
        <p id="pin-message" role="status" className="text-sm text-muted">
          {pin ? `Pin placed at ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}` : 'Choose a neighborhood to place the pin at its center.'}
        </p>
      )}
    </section>
  )
}
