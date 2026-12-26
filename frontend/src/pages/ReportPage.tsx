import type { Point, PublicReport } from '../types'
import { errorMessage } from '../errors'
import { useLanguage } from '../i18n/useLanguage'
import { useState, type SubmitEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { readDraft, saveDraft, type Draft } from '../draft'
import { createReport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { categories, categoryKeys } from '../categories'
import CategoryChip from '../components/CategoryChip'
import LocationPicker from '../components/LocationPicker'
import NearbyReports from '../components/NearbyReports'
import PhotoInput from '../components/PhotoInput'
import { photoError } from '../components/photoError'
import { ImpactFields, ImpactSummary } from '../components/ReportImpact'
import ReportDetails from '../components/ReportDetails'
import { reportFieldError, reportFields } from '../components/reportFields'
import ReportReview from '../components/ReportReview'
import ReportSteps from '../components/ReportSteps'
import ReportSuccess from '../components/ReportSuccess'
import YourReports from '../components/YourReports'
import styles from './ReportPage.module.css'

type ReportFormProps = { userId: string; onSuccess: (report: PublicReport) => void; onDiscard: () => void }

// Focus the first error in the current step so keyboard users can correct it.
function firstInvalidField({ step, pin, category, details }: Draft) {
  if (step === 1 && !pin) return '#neighborhood'
  if (step === 2 && !category) return '#report-categories button'
  if (step === 3) {
    for (const field of reportFields) {
      if (reportFieldError(details[field.name], field)) return '#' + field.name
    }
  }
  return null
}

function ReportForm({ userId, onSuccess, onDiscard }: ReportFormProps) {
  const { t, language } = useLanguage()
  const [params] = useSearchParams()
  const suggested = categoryKeys.find(key => key === params.get('category'))
  const [resumed] = useState(() => readDraft(userId))
  // Retries reuse this id. "Report another" mounts a fresh form.
  const [draft, setDraft] = useState<Draft>(() => resumed ?? {
    requestId: crypto.randomUUID(), step: 1, pin: null, details: { title: '', description: '' },
    category: suggested ?? '',
  })
  const { requestId, step, pin, category, details } = draft
  const [storageError, setStorageError] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [attempted, setAttempted] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  // Files must be selected again after reloading. Keep the request ID for safe retries.
  function updateDraft(change: Partial<Draft>) {
    const next = { ...draft, ...change }
    setDraft(next)
    setStorageError(!saveDraft(userId, next))
  }

  function chooseLocation(point: Point | null, error: string) {
    updateDraft({ pin: point })
    setLocationError(error)
  }

  function goToStep(number: number) {
    setAttempted(false)
    setMessage('')
    updateDraft({ step: number })
  }

  function edit(number: number) {
    // The photo picker is already on the review step.
    if (number === 4) document.getElementById('photo')?.focus()
    else goToStep(number)
  }

  function next(form: HTMLFormElement) {
    setAttempted(true)
    const invalidField = firstInvalidField(draft)
    if (invalidField) {
      form.querySelector<HTMLElement>(invalidField)?.focus()
      return
    }
    goToStep(step + 1)
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    if (step < 4) next(event.currentTarget)
    else submit()
  }

  async function submit() {
    if (!pin || !category) return
    setMessage('')
    if (photoError(photo)) return document.getElementById('photo')?.focus()

    const report = {
      requestId,
      title: details.title.trim(),
      description: details.description.trim(),
      category,
      photo,
      affectedGroups: draft.impact?.affectedGroups,
      accessEffects: draft.impact?.accessEffects,
      severity: draft.impact?.severity,
      ...pin,
    }

    setSending(true)
    try {
      const data = await createReport(report)
      saveDraft(userId, null)
      onSuccess(data.report)
    } catch (err) {
      setMessage(errorMessage(err))
      setSending(false)
    }
  }

  const submitLabel = sending ? 'Sending…' : 'Submit report'
  return (
    <form noValidate onSubmit={handleSubmit} className={styles.form}>
      <ReportSteps step={step} />
      {resumed && suggested && category !== suggested && step <= 2 && (
        <p className={styles.draft}>{t('Your draft takes priority. Change the category in step 2 if needed.')}</p>
      )}
      {(pin || details.description || details.title || storageError) && (
        <div className={styles.draft}>
          <span>{storageError ? t('Draft storage unavailable') : t('Draft saved on this device · Photos excluded')}</span>
          <button type="button" className="text-link" disabled={sending} onClick={() => {
            saveDraft(userId, null)
            onDiscard()
          }}>{t('Discard draft')}</button>
        </div>
      )}
      {step === 1 && (
        <LocationPicker pin={pin} category={category} onChange={chooseLocation}
          error={locationError || (attempted && !pin ? 'Pick a location inside Sarajevo' : '')} />
      )}
      {step === 2 && (
        <div className={`glass ${styles.panel}`}>
          {/* Screen readers read the error together with the category buttons. */}
          <fieldset id="report-categories" aria-labelledby="step-heading"
            aria-describedby={attempted && !category ? 'category-error' : undefined}>
            <div className={styles.categories}>
              {categoryKeys.map(key => (
                <CategoryChip key={key} category={categories[key]} active={category === key} onClick={() => updateDraft({ category: key })} />
              ))}
            </div>
            {attempted && !category && <p id="category-error" role="alert" className={styles.problem}>{t('Choose a category.')}</p>}
          </fieldset>
          {pin && category && (
            <NearbyReports key={`${pin.lat},${pin.lng},${category},${language}`} pin={pin} category={category} />
          )}
        </div>
      )}
      {step === 3 && (
        <div className={`glass ${styles.panel}`}>
          <ReportDetails details={details} onChange={details => updateDraft({ details })} attempted={attempted} />
          <ImpactFields value={draft.impact ?? {}} change={next => updateDraft({ impact: { ...draft.impact, ...next } })} />
        </div>
      )}
      {/* Keep the native file selection when going back to edit another field. */}
      {(step === 4 || photo) && (
        <div hidden={step !== 4} className={`glass ${styles.panel}`}>
          <PhotoInput
            name="photo"
            label={t('Photo (optional)')}
            hint={t('Photos are checked by staff before they are public.')}
            file={photo}
            disabled={sending || step !== 4}
            onChange={(file) => {
              setPhoto(file)
              setMessage('')
            }}
          />
          {step === 4 && pin && category && (
            <ReportReview pin={pin} category={category} details={details} photo={photo}
              onEdit={edit} disabled={sending} />
          )}
          {step === 4 && draft.impact && <ImpactSummary value={draft.impact} />}
          {message && <p className="error-box" role="alert">{t(message)}</p>}
        </div>
      )}
      <div className={styles.actions}>
        {step > 1 && (
          <button type="button" className={`secondary ${styles.back}`} disabled={sending} onClick={() => goToStep(step - 1)}>
            {t('Back')}
          </button>
        )}
        <button type="submit" className="primary" disabled={sending}>
          {step < 4 ? t('Next') : t(submitLabel)}
        </button>
      </div>
    </form>
  )
}

export default function ReportPage() {
  const { t, language } = useLanguage()
  const [params] = useSearchParams()
  const requested = categoryKeys.find(key => key === params.get('category'))
  const signIn = requested ? '/signin?next=' + encodeURIComponent('/report?category=' + requested) : '/signin?next=/report'
  const { user, loading, error, sessionEnded } = useAuth()
  const [report, setReport] = useState<PublicReport | null>(null)
  const [version, setVersion] = useState(0)

  if (loading) return <p role="status" className={styles.loading}>{t('Checking your session…')}</p>
  if (error) return <p role="alert" className={`error-box ${styles.error}`}>{t(error)}</p>
  if (sessionEnded) return <Navigate to={signIn} replace />
  if (user?.role !== 'resident') {
    return (
      <section className="page-panel">
        <h1>{t('Report a problem')}</h1>
        {user ? (
          <p>{t('Staff accounts cannot report or support. Sign out to use a resident account.')}</p>
        ) : (
          <>
            <p>{t('Sign in as a resident to mark a problem on the Sarajevo map and track its progress.')}</p>
            <Link className="primary" to={signIn}>{t('Sign in')}</Link>
          </>
        )}
      </section>
    )
  }

  if (report) return <ReportSuccess code={report.code} hasPhoto={Boolean(report.photo)} onReset={() => setReport(null)} />
  return (
    <div className={styles.page}>
      <h1 className="page-title">{t('Report a problem')}</h1>
      <YourReports key={language} />
      <ReportForm key={version} userId={user.id} onSuccess={setReport} onDiscard={() => setVersion(v => v + 1)} />
    </div>
  )
}
