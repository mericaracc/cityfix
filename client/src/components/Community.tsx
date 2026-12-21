import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { getFollows, setFollow, getRating, saveRating, getRatings, type Rating } from '../api'
import { neighborhoods } from '../neighborhoods'
import { useT } from '../i18n/useLanguage'
import { errorMessage } from '../errors'
import { hasOffensiveWords } from '../profanity'
import useFetch from '../useFetch'
import styles from './Community.module.css'

export function Follows() {
  const t = useT()
  const { data, error, setData } = useFetch(getFollows)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function change(place: string, follow: boolean) {
    setBusy(true)
    setMessage('')
    try {
      setData(await setFollow(place, follow))
      setName('')
    } catch (err) {
      setMessage(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`glass ${styles.panel}`}>
      <h2 className="section-title">{t('Follow neighborhoods')}</h2>
      <p>{t('Get notifications for new reports and status changes in these areas.')}</p>
      {data && <>
        <div className={styles.row}>
          <select id="follow-neighborhoods" aria-label={t('Neighborhood')} className="form-input" value={name}
            disabled={busy} onChange={e => setName(e.target.value)}>
            <option value="">{t('Choose a neighborhood')}</option>
            {Object.keys(neighborhoods).filter(n => !data.names.includes(n)).map(n => <option key={n}>{n}</option>)}
          </select>
          <button className="primary" disabled={!name || busy} onClick={() => change(name, true)}>{t('Follow')}</button>
        </div>
        <div className={styles.row} aria-live="polite">
          {data.names.map(n => <button key={n} className="secondary" disabled={busy}
            aria-label={t('Unfollow {name}', { name: n })} onClick={() => change(n, false)}>{n} ×</button>)}
        </div>
      </>}
      {(message || error) && <p role="alert">{t(message || error)}</p>}
    </section>
  )
}

function RatingForm({ code, initial }: { code: string; initial: Rating | null }) {
  const t = useT()
  const [stars, setStars] = useState(initial?.stars ?? 0)
  const [comment, setComment] = useState(initial?.comment ?? '')
  const [saved, setSaved] = useState(Boolean(initial))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    // The server checks again. This only saves a round trip.
    if (hasOffensiveWords(comment)) return setError('Please remove offensive words from the comment')
    setBusy(true)
    setError('')
    try {
      await saveRating(code, { stars, comment })
      setSaved(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className={styles.panel} disabled={busy}>
      <legend className="section-title">{t('Rate this repair')}</legend>
      <div className={styles.row}>
        {[1, 2, 3, 4, 5].map(n => <button key={n} className={styles.star}
          aria-label={t('{n} out of 5', { n })} aria-pressed={stars === n}
          onClick={() => { setStars(n); setSaved(false) }}>{n <= stars ? '★' : '☆'}</button>)}
      </div>
      <label>{t('Comment for staff (optional)')}
        <textarea className="form-input" maxLength={500} value={comment}
          onChange={e => { setComment(e.target.value); setSaved(false) }} />
      </label>
      <button className="secondary" disabled={!stars || saved} onClick={save}>{t('Save rating')}</button>
      {saved && <p role="status">{t('Rating saved')}</p>}
      {error && <p role="alert">{t(error)}</p>}
    </fieldset>
  )
}

export function RepairRating({ code }: { code: string }) {
  const t = useT()
  const { data, error } = useFetch(useCallback(() => getRating(code), [code]))
  if (error) return <p role="alert">{t(error)}</p>
  return data && <RatingForm code={code} initial={data.rating} />
}

export function Feedback() {
  const t = useT()
  const { data, error } = useFetch(getRatings)
  if (error) return <p role="alert">{t(error)}</p>
  if (!data) return null
  const { ratings } = data
  const average = ratings.reduce((sum, item) => sum + item.stars, 0) / ratings.length
  return (
    <details className={`glass ${styles.panel} ${styles.feedback}`}>
      <summary>{t('Repair ratings')} · {ratings.length ? average.toFixed(1) + ' / 5' : t('No ratings yet')} ({ratings.length})</summary>
      {ratings.map(item => <p key={item.code}>
        <Link className="text-link" to={'/track/' + item.code}>{item.code}</Link> · {item.stars} ★ {item.comment}
      </p>)}
    </details>
  )
}
