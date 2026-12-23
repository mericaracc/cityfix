import { useRef, useState } from 'react'
import { useT } from '../i18n/useLanguage'
import { insideSarajevo, neighborhoods } from '../neighborhoods'
import PickerMap from './PickerMap'
import type { Category, Point } from '../types'
import styles from './LocationPicker.module.css'

type LocationPickerProps = {
  headingId?: string
  pin: Point | null
  category: Category | ''
  // The error is an English message; the form translates it.
  onChange: (pin: Point | null, error: string) => void
  error: string | false
}

export default function LocationPicker({ pin, category, onChange, error, headingId = 'step-heading' }: LocationPickerProps) {
  const t = useT()
  const fieldId = headingId === 'step-heading' ? 'neighborhood' : headingId + '-neighborhood'
  const [locating, setLocating] = useState(false)
  // Coming back to this step remounts the picker: a pin at a neighbourhood's centre
  // was placed from the list, so show that name again instead of "Custom location".
  const [neighborhood, setNeighborhood] = useState(() => Object.keys(neighborhoods).find((name) =>
    pin?.lat === neighborhoods[name].lat && pin?.lng === neighborhoods[name].lng) ?? '')
  // Counts location requests; only the newest may place the pin. A ref, because it must not re-render.
  const request = useRef(0)

  function placePin(point: Point, name = '') {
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
    function fail(error?: GeolocationPositionError) {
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
    <section className={`glass ${styles.picker}`} aria-labelledby={headingId}>
      <p className={styles.hint}>{t('Click the map to drop a pin. Drag it to adjust the location.')}</p>
      <div className={styles.map}>
        <PickerMap pin={pin} category={category} placePin={placePin} />
      </div>
      <div className={styles.controls}>
        <div className={styles.neighborhood}>
          <label htmlFor={fieldId} className={styles.label}>{t('Neighborhood')}</label>
          <select
            className="form-input"
            id={fieldId}
            value={neighborhood}
            onChange={(event) => placePin(neighborhoods[event.target.value], event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={headingId + "-pin-message"}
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
        <p id={headingId + "-pin-message"} role="alert" className="error-box">{t(error)}</p>
      ) : (
        <p id={headingId + "-pin-message"} role="status" className={styles.message}>
          {pin ? t('Pin placed at {lat}, {lng}', { lat: pin.lat.toFixed(5), lng: pin.lng.toFixed(5) })
            : t('Choose a neighborhood to place the pin at its center.')}
        </p>
      )}
    </section>
  )
}
