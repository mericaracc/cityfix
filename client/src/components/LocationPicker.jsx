import { lazy, useCallback, useRef, useState } from 'react'
import { useT } from '../i18n/LanguageProvider'
import { insideSarajevo, neighborhoods } from '../neighborhoods'
import MapSlot from '../map/MapSlot'

const PickerMap = lazy(() => import('./PickerMap'))

export default function LocationPicker({ pin, category, onChange, error }) {
  const t = useT()
  const [locating, setLocating] = useState(false)
  // Coming back to this step remounts the picker: a pin at a neighbourhood's centre
  // was placed from the list, so show that name again instead of "Custom location".
  const [neighborhood, setNeighborhood] = useState(() => Object.keys(neighborhoods).find((name) =>
    pin?.lat === neighborhoods[name].lat && pin?.lng === neighborhoods[name].lng) ?? '')
  const request = useRef(0)

  // Keep the marker in place if the form re-renders during a drag.
  const placePin = useCallback((point, name = '') => {
    // A manual choice takes priority over a pending geolocation request.
    request.current++
    setLocating(false)
    setNeighborhood(name)
    if (!insideSarajevo(point)) {
      onChange(null, 'Pick a location inside Sarajevo')
      return
    }
    onChange({ lat: point.lat, lng: point.lng }, '')
  }, [onChange])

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
    <section className="glass min-w-0 space-y-3 p-4 sm:p-5" aria-labelledby="step-heading">
      <p className="text-sm text-secondary">{t('Click the map to drop a pin. Drag it to adjust the location.')}</p>
      <div className="isolate h-72 overflow-hidden rounded-xl border border-edge lg:h-96">
        <MapSlot message={t('Map unavailable — choose a neighborhood below.')}>
          <PickerMap pin={pin} category={category} placePin={placePin} />
        </MapSlot>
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
