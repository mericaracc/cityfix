import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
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

const impactIcons = {
  completed: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',
  sites: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM9 10l2 2 4-4',
  kg: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  trees: 'M12 2 5 11h3l-5 6h18l-5-6h3ZM12 17v5',
  parks: 'M3 21h18M4 21v-7h10v7M3 17h12M5 14v-4h8v4M18 21v-9m0 0c-6 0-2-10 0-10s6 10 0 10Z',
  hours: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
}

function ImpactPanel({ impact, demo }: { impact: Impact, demo: boolean }) {
  const { t, locale } = useLanguage()
  const format = new Intl.NumberFormat(locale)
  const labels = { completed: 'Completed events', ...metrics }
  return <section id="impact" tabIndex={-1} className={`${styles.panel} ${styles.impactPanel}`}>
    <h2 className="section-title">{t('Environmental impact')}</h2>
    <p>{t(demo ? 'Totals include completed demo events.' : 'Staff-reported results from completed events only.')}</p>
    <dl className={styles.metrics}>
      {(Object.keys(labels) as (keyof typeof labels)[]).map(key =>
        <div key={key}>
          <dt>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={impactIcons[key]} />
            </svg>
            {t(labels[key])}
          </dt>
          <dd>{format.format(impact[key])}</dd>
        </div>)}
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

function EventDate({ day }: { day: string }) {
  const { locale } = useLanguage()
  const date = new Date(day + 'T12:00:00')
  return <time className={styles.eventDate} dateTime={day}>
    <span>{date.toLocaleDateString(locale, { month: 'short' })}</span>
    <strong>{date.getDate()}</strong>
    <span>{date.getFullYear()}</span>
  </time>
}

function EventCard({ event, today, save }: { event: Activity; today: string; save: SaveCivic }) {
  const t = useT()
  const { user } = useAuth()
  return <article className={styles.eventCard}
    data-completed={Boolean(event.finished)}>
    <EventDate day={event.day} />
    <div className={styles.eventInfo}>
      <h3>{event.title.startsWith('[Demo] ') ? (
        <>{event.title.slice(7)} <span className={styles.demo}>{t('Demo')}</span></>
      ) : event.title}</h3>
      <p>{event.meeting}</p>
    </div>
    <div className={styles.eventMeta}>
      <span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1" />
        </svg>
        {t('Registered volunteers')} · {event.participants}
      </span>
      {event.lat && event.lng && <a className="text-link" target="_blank" rel="noopener noreferrer"
        href={`https://www.openstreetmap.org/?mlat=${event.lat}&mlon=${event.lng}#map=17/${event.lat}/${event.lng}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        {t('Show on map')} ↗︎</a>}
    </div>
    {event.finished ? <details className={styles.eventResults}>
      <summary>{t('Completed · view results')}</summary>
      {Object.entries(metrics).map(([key, label]) =>
        <p key={key}>{t(label)} <strong>{event[key as keyof typeof metrics]}</strong></p>)}
    </details> : user?.role === 'admin' && event.day <= today
      ? <Results event={event} save={save} />
      : event.day < today ? <span>{t('Registration closed')}</span>
        : user?.role === 'resident' && <button className={event.joined ? 'secondary' : 'primary'}
          onClick={() => save('events/' + event.id + '/join', { join: !event.joined })}>
          {t(event.joined ? 'Leave event' : 'Join event')}</button>}
  </article>
}

export default function CommunityPage() {
  const t = useT()
  const { user } = useAuth()
  const { data, error, setData } = useFetch(getCivic)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const { hash } = useLocation()
  const ready = Boolean(data)
  // The destination section only exists after the community data arrives.
  useEffect(() => {
    if (ready && hash) document.getElementById(hash.slice(1))?.focus()
  }, [hash, ready])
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
  // The API supplies today's date in Sarajevo, independent of the visitor's time zone.
  const upcoming = data.events.filter(event => !event.finished && event.day >= data.today)
  const past = data.events.filter(event => event.finished || event.day < data.today)
    .sort((a, b) => b.day.localeCompare(a.day))
  return <div className={styles.page}>
    <h1 className="page-title">{t('Community')}</h1>
    <nav className={styles.actions}>
      <a className="secondary" href="#events">{t('Volunteer events')}</a>
      <a className="secondary" href="#impact">{t('Environmental impact')}</a>
      <a className="secondary" href="#access">{t('Accessibility map')}</a>
    </nav>
    {!user && <Link className="text-link" to="/signin?next=/community">{t('Sign in to volunteer or share an update')}</Link>}
    <fieldset disabled={busy} className={styles.content}>
      <section id="events" tabIndex={-1} className={`${styles.panel} ${styles.eventPanel}`}>
        <h2 className="section-title">{t('Volunteer events')}</h2>
        {user?.role === 'admin' && <NewEvent today={data.today} save={save} />}
        {!upcoming.length && <p>{t('No upcoming events. Check back soon.')}</p>}
        {upcoming.map(event => <EventCard key={event.id} event={event} today={data.today} save={save} />)}
      </section>
      {past.length > 0 && <section className={`${styles.panel} ${styles.eventPanel}`} aria-labelledby="past-events">
        <h2 id="past-events" className="section-title">{t('Past events')}</h2>
        {past.map(event => <EventCard key={event.id} event={event} today={data.today} save={save} />)}
      </section>}
      <ImpactPanel demo={data.events.some(event => event.finished && event.title.startsWith('[Demo] '))} impact={data.impact} />
      <AccessMap places={data.places} save={save} />
    </fieldset>
    {(notice || failure) && <div className={styles.notice} role={failure ? 'alert' : 'status'}>
      {failure || notice}
      <button className="secondary" onClick={() => { setFailure(''); setNotice('') }}>{t('Close')}</button>
    </div>}
  </div>
}
