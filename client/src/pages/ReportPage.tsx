import type { Category, Point, PublicReport } from '../types'
import { errorMessage } from '../errors'
import { useLanguage } from '../i18n/useLanguage'
import { useState, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { createReport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { categories, categoryKeys } from '../categories'
import CategoryChip from '../components/CategoryChip'
import LocationPicker from '../components/LocationPicker'
import NearbyReports from '../components/NearbyReports'
import PhotoInput from '../components/PhotoInput'
import { photoError } from '../components/photoError'
import ReportDetails from '../components/ReportDetails'
import { reportFieldError, reportFields } from '../components/reportFields'
import ReportReview from '../components/ReportReview'
import ReportSteps from '../components/ReportSteps'
import ReportSuccess from '../components/ReportSuccess'
import YourReports from '../components/YourReports'
import styles from './ReportPage.module.css'

type ReportFormProps = { onSuccess: (report: PublicReport) => void }

function ReportForm({ onSuccess }: ReportFormProps) {
  const { t, language } = useLanguage()
  // Retries reuse this id. "Report another" mounts a fresh form.
  const [requestId] = useState(() => crypto.randomUUID())
  const [step, setStep] = useState(1)
  const [pin, setPin] = useState<Point | null>(null)
  const [locationError, setLocationError] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [details, setDetails] = useState({ title: '', description: '' })
  const [photo, setPhoto] = useState<File | null>(null)
  const [attempted, setAttempted] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  function chooseLocation(point: Point | null, error: string) {
    setPin(point)
    setLocationError(error)
  }

  function goToStep(number: number) {
    setAttempted(false)
    setMessage('')
    setStep(number)
  }

  function edit(number: number) {
    // The photo picker is already on the review step.
    if (number === 4) document.getElementById('photo')?.focus()
    else goToStep(number)
  }

  function next(form: HTMLFormElement) {
    setAttempted(true)
    // Only validated coordinates reach this form from LocationPicker.
    if (step === 1 && !pin) return form.querySelector<HTMLElement>('#neighborhood')?.focus()
    if (step === 2 && !category) return form.querySelector<HTMLButtonElement>('#report-categories button')?.focus()
    if (step === 3) {
      const invalid = reportFields.find((field) => reportFieldError(details[field.name], field))
      if (invalid) return document.getElementById(invalid.name)?.focus()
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
      ...pin,
    }

    setSending(true)
    try {
      const data = await createReport(report)
      onSuccess(data.report)
    } catch (err) {
      setMessage(errorMessage(err))
      setSending(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className={styles.form}>
      <ReportSteps step={step} />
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
                <CategoryChip key={key} category={categories[key]} active={category === key} onClick={() => setCategory(key)} />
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
          <ReportDetails details={details} onChange={setDetails} attempted={attempted} />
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
          {step < 4 ? t('Next') : sending ? t('Sending…') : t('Submit report')}
        </button>
      </div>
    </form>
  )
}

export default function ReportPage() {
  const { t, language } = useLanguage()
  const { user, loading, error, sessionEnded } = useAuth()
  const [report, setReport] = useState<PublicReport | null>(null)

  if (loading) return <p role="status" className={styles.loading}>{t('Checking your session…')}</p>
  if (error) return <p role="alert" className={`error-box ${styles.error}`}>{t(error)}</p>
  if (sessionEnded) return <Navigate to="/signin?next=/report" replace />
  if (user?.role !== 'resident') {
    return (
      <section className="page-panel">
        <h1>{t('Report a problem')}</h1>
        {user ? (
          <p>{t('Staff accounts cannot report or support. Sign out to use a resident account.')}</p>
        ) : (
          <>
            <p>{t('Sign in as a resident to mark a problem on the Sarajevo map and track its progress.')}</p>
            <Link className="primary" to="/signin?next=/report">{t('Sign in')}</Link>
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
      <ReportForm onSuccess={setReport} />
    </div>
  )
}
