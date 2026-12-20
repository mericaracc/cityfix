import { useState } from 'react'
import { Link } from 'react-router'
import { getCivic, updateCivic, type Activity, type Impact } from '../api'
import { useAuth } from '../auth/AuthContext'
import { useLanguage, useT } from '../i18n/useLanguage'
import { errorMessage } from '../errors'
import useFetch from '../useFetch'
import LocationPicker from '../components/LocationPicker'
import type { Point } from '../types'
import AccessMap from '../components/AccessMap'
import styles from './CommunityPage.module.css'

const metrics = {
  sites: 'Sites cleaned', kg: 'Waste collected (kg)', trees: 'Trees planted',
  parks: 'Parks cleaned', hours: 'Volunteer hours',
}
export type SaveCivic = (path: string, fields: Record<string, string | number | boolean>) => Promise<boolean>

function ImpactPanel({ impact }: { impact: Impact }) {
  const t = useT()
  return <section id="impact" className={styles.panel}>
    <h2 className="section-title">{t('Environmental impact')}</h2>
    <p>{t('Staff-reported results from completed events only.')}</p>
    <dl className={styles.metrics}>
      {Object.entries({ completed: 'Completed events', ...metrics }).map(([key, label]) =>
        <div key={key}><dt>{t(label)}</dt><dd>{impact[key as keyof Impact]}</dd></div>)}
    </dl>
  </section>
}

function NewEvent({ today, save }: { today: string; save: SaveCivic }) {
  const t = useT()
  const [pin, setPin] = useState<Point | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  return <details open={open} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary id="meeting-heading">{t('Create event')}</summary>
    <form className={styles.form} onSubmit={async e => {
      e.preventDefault()
      const form = e.currentTarget
      const data = new FormData(form)
      if (!pin) return setError('Pick a location inside Sarajevo')
      if (await save('events', {
        lat: pin.lat, lng: pin.lng,
        title: String(data.get('title')), meeting: String(data.get('meeting')), day: String(data.get('day')),
      })) {
        form.reset()
        setPin(null)
        setOpen(false)
      }
    }}>
      <label>{t('Event name')}<input className="form-input" name="title" required maxLength={100} /></label>
      <label>{t('Date in Sarajevo')}<input className="form-input" name="day" type="date" min={today} required /></label>
      <label>{t('Meeting point and time')}<input className="form-input" name="meeting" required maxLength={160} /></label>
      {open && <LocationPicker headingId="meeting-heading" pin={pin} category="" error={error || false}
        onChange={(point, message) => { setPin(point); setError(message) }} />}
      <button className="primary">{t('Publish event')}</button>
    </form>
  </details>
}

function Results({ event, save }: { event: Activity; save: SaveCivic }) {
  const t = useT()
  return <details>
    <summary>{t('Record results')}</summary>
    <form className={styles.form} onSubmit={e => {
      e.preventDefault()
      const values = new FormData(e.currentTarget)
      const results = Object.fromEntries(Object.keys(metrics).map(key => [key, Number(values.get(key))]))
      void save('events/' + event.id + '/finish', results)
    }}>
      {Object.entries(metrics).map(([key, label]) =>
        <label key={key}>{t(label)}<input className="form-input" type="number" min="0" max="100000"
          defaultValue="0" required name={key} /></label>)}
      <p>{t('Final results cannot be edited. Check before saving.')}</p>
      <button className="primary">{t('Complete event')}</button>
    </form>
  </details>
}

export default function CommunityPage() {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const { data, error, setData } = useFetch(getCivic, [])
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [notice, setNotice] = useState('')
  const save: SaveCivic = async (path, fields) => {
    if (busy) return false
    setBusy(true)
    setFailure('')
    setNotice('')
    try {
      await updateCivic(path, fields)
      setData(await getCivic())
      setNotice(t('Changes saved'))
      return true
    } catch (err) {
      setFailure(t(errorMessage(err)))
      return false
    } finally {
      setBusy(false)
    }
  }
  if (!data) return <p className="page-panel" role="status">{t(error || 'Loading…')}</p>
  return <div className={styles.page}>
    <h1 className="page-title">{t('Community')}</h1>
    <nav className={styles.actions}>
      <a className="secondary" href="#events">{t('Volunteer events')}</a>
      <a className="secondary" href="#impact">{t('Environmental impact')}</a>
      <a className="secondary" href="#access">{t('Accessibility map')}</a>
    </nav>
    {!user && <Link className="text-link" to="/signin?next=/community">{t('Sign in to volunteer or share an update')}</Link>}
    <fieldset disabled={busy} className={styles.content}>
      <section id="events" className={styles.panel}>
        <h2 className="section-title">{t('Volunteer events')}</h2>
        {user?.role === 'admin' && <NewEvent today={data.today} save={save} />}
        {!data.events.length && <p>{t('No events yet. Check back for local activities.')}</p>}
        {data.events.map(event => <article key={event.id} className={styles.row}>
          <div>
            <time dateTime={event.day}>{new Date(event.day + 'T12:00:00').toLocaleDateString(locale, { dateStyle: locale === 'en-GB' ? 'long' : 'short' })}</time>
            <h3>{event.title}</h3>
            <p>{event.meeting}</p>
            {event.lat && event.lng && <a className="text-link" target="_blank" rel="noopener noreferrer"
              href={`https://www.openstreetmap.org/?mlat=${event.lat}&mlon=${event.lng}#map=17/${event.lat}/${event.lng}`}>
              {t('Show on map')} ↗</a>}
            <p>{t('Registered volunteers')} · {event.participants}</p>
          </div>
          {event.finished ? <details>
            <summary>{t('Completed · view results')}</summary>
            {Object.entries(metrics).map(([key, label]) =>
              <p key={key}>{t(label)} · {event[key as keyof typeof metrics]}</p>)}
          </details> : user?.role === 'admin' && event.day <= data.today
            ? <Results event={event} save={save} />
            : event.day < data.today ? <span>{t('Registration closed')}</span>
              : user?.role === 'resident' && <button className={event.joined ? 'secondary' : 'primary'}
                onClick={() => save('events/' + event.id + '/join', { join: !event.joined })}>
                {t(event.joined ? 'Leave event' : 'Join event')}</button>}
        </article>)}
      </section>
      <ImpactPanel impact={data.impact} />
      <AccessMap places={data.places} save={save} />
    </fieldset>
    {(notice || failure) && <div className={styles.notice} role={failure ? 'alert' : 'status'}>
      {failure || notice}
      <button className="secondary" onClick={() => { setFailure(''); setNotice('') }}>{t('Close')}</button>
    </div>}
  </div>
}
