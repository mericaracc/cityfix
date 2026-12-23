import LineIcon from './LineIcon'
import { paths } from './linePaths'
import { useEffect, useState } from 'react'
import { Marker, type Map } from 'maplibre-gl'
import type { Facility } from '../api'
import type { Point } from '../types'
import { useAuth } from '../auth/AuthContext'
import { useLanguage, useT } from '../i18n/useLanguage'
import BaseMap from '../map/BaseMap'
import { moveMap } from '../map/view'
import LocationPicker from './LocationPicker'
import type { SaveCivic } from '../pages/CommunityPage'
import styles from '../pages/CommunityPage.module.css'

const facilities = {
  Ramp: { icon: 'ramp', tone: 'cyan' },
  Lift: { icon: 'lift', tone: 'violet' },
  'Accessible toilet': { icon: 'toilet', tone: 'lime' },
  'Accessible parking': { icon: 'parking', tone: 'amber' },
} as const
const kinds = Object.keys(facilities)

function facilityStyle(kind: string) {
  return facilities[kind as keyof typeof facilities] ?? facilities.Ramp
}

// MapLibre owns marker elements, so draw the same path used by the React list.
function markerIcon(kind: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  path.setAttribute('d', paths[facilityStyle(kind).icon])
  svg.append(path)
  return svg
}

function Pins({ map, places, selected, select }: {
  map: Map; places: Facility[]; selected?: Facility; select: (id: number) => void
}) {
  const t = useT()
  useEffect(() => {
    const pins = places.map(place => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = styles.pin
      button.dataset.tone = facilityStyle(place.kind).tone
      button.append(markerIcon(place.kind))
      button.title = [t(place.kind), place.name, place.sample ? t('Demo') : ''].join(' ')
      button.setAttribute('aria-label', button.title + ' #' + place.id)
      button.onclick = () => select(place.id)
      return new Marker({ element: button }).setLngLat(place).addTo(map)
    })
    return () => pins.forEach(pin => pin.remove())
  }, [map, places, select, t])
  useEffect(() => {
    if (selected) moveMap(map, { center: selected, zoom: 16 })
    else if (places.length) {
      const xs = places.map(p => p.lng)
      const ys = places.map(p => p.lat)
      map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]],
        { padding: 48, maxZoom: 15, duration: 0 })
    }
  }, [map, selected, places])
  return null
}

function NewPlace({ save }: { save: SaveCivic }) {
  const t = useT()
  const [pin, setPin] = useState<Point | null>(null)
  const [error, setError] = useState('')
  return <form className={styles.form} onSubmit={async e => {
    e.preventDefault()
    if (!pin) return setError('Pick a location inside Sarajevo')
    const form = e.currentTarget
    const fields = new FormData(form)
    if (await save('places', { name: String(fields.get('name')), kind: String(fields.get('kind')),
      lat: pin.lat, lng: pin.lng })) {
      form.reset()
      setPin(null)
    }
  }}>
    <label>{t('Facility name')}<input className="form-input" name="name" required maxLength={100} /></label>
    <label>{t('Facility type')}<select name="kind" className="form-input">
      {kinds.map(k => <option key={k} value={k}>{t(k)}</option>)}
    </select></label>
    <LocationPicker pin={pin} category="accessibility" error={error || false}
      onChange={(point, message) => { setPin(point); setError(message) }} />
    <button className="primary">{t('Save facility')}</button>
  </form>
}

export default function AccessMap({ places, save }: { places: Facility[]; save: SaveCivic }) {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const [now] = useState(Date.now)
  const [kind, setKind] = useState('')
  const [adding, setAdding] = useState(false)
  const [id, select] = useState(0)
  const visible = places.filter(p => !kind || p.kind === kind)
  const selected = visible.find(p => p.id === id)
  return <section className={styles.panel} id="access" tabIndex={-1}>
    <h2 className="section-title">{t('Accessibility map')}</h2>
    <p>{t('Demo pins are fictional. Resident updates are not verified.')}</p>
    <div className={styles.actions}>
      <select className="form-input" aria-label={t('Facility type')} value={kind}
        onChange={e => { setKind(e.target.value); select(0) }}>
        <option value="">{t('All facilities')}</option>
        {kinds.map(k => <option value={k} key={k}>{t(k)}</option>)}
      </select>
      {user?.role === 'admin' && <button className="secondary" id="step-heading" aria-expanded={adding}
        onClick={() => setAdding(!adding)}>{t(adding ? 'Close' : 'Add facility')}</button>}
      {selected && <button className="secondary" onClick={() => select(0)}>{t('Show all pins')}</button>}
    </div>
    {adding && <NewPlace save={async (path, fields) => {
      const ok = await save(path, fields)
      if (ok) { setAdding(false); select(0); setKind('') }
      return ok
    }} />}
    <div className={styles.map}>
      <BaseMap view={{ center: [18.416, 43.856], zoom: 13 }} fallback={t('Map unavailable. Use the list below.')}>
        {map => <Pins map={map} places={visible} selected={selected} select={select} />}
      </BaseMap>
    </div>
    <div className={styles.facilities}>
      {(selected ? [selected] : visible).map(p => <article className={styles.facility} key={p.id}>
        <div className={styles.place}>
          <span className={styles.kind} data-tone={facilityStyle(p.kind).tone}>
            <LineIcon name={facilityStyle(p.kind).icon} />
          </span>
          <div>
            <button className={styles.placeLink} onClick={() => select(p.id)}>
              {t(p.kind)} · {p.name} {p.sample ? <span className={styles.demo}>{t('Demo')}</span> : null}
            </button>
            <details className={styles.coordinates}>
              <summary>{t('Coordinates')}</summary>
              {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
            </details>
          </div>
        </div>
        <p>{t('Community reports · Not verified by the city')}</p>
        {p.latest ? <>
          <p><strong>{t('Residents reporting')} · {(p.working ?? 0) + (p.unavailable ?? 0)}</strong>
            {p.working && p.unavailable ? ' · ' + t('Mixed reports') : null}
          </p>
          <div className={styles.observations}>
            <span data-tone="lime">{t('Working')} · {p.working}</span>
            <span data-tone="coral">{t('Out of service')} · {p.unavailable}</span>
          </div>
          <p>{t('Last update')} · <time dateTime={p.latest}>{new Date(p.latest).toLocaleString(locale)}</time>
            {now - Date.parse(p.latest) > 7 * 86400000 && <strong className={styles.stale}>{t('Over a week old · Check again')}</strong>}</p>
        </> : <p className={styles.noUpdates}>{t('No updates yet')}</p>}
        {user?.role === 'resident' && <div className={styles.actions}>
          {[1, 0].map(value => <button key={value} className={p.mine === value ? 'primary' : 'secondary'}
            aria-label={[t(value ? 'Working' : 'Out of service'), t(p.kind), p.name].join(' · ')}
            aria-pressed={p.mine === value} onClick={() => save('places/' + p.id, { available: Boolean(value) })}>
            {t(value ? 'Working' : 'Out of service')}</button>)}
        </div>}
      </article>)}
    </div>
  </section>
}
