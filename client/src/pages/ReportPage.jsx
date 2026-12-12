import { useT } from '../i18n/LanguageProvider'
import { useCallback, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { createReport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { categories } from '../categories'
import CategoryChip from '../components/CategoryChip'
import LocationPicker from '../components/LocationPicker'
import NearbyReports from '../components/NearbyReports'
import PhotoInput, { photoError } from '../components/PhotoInput'
import ReportDetails, { reportFieldError, reportFields } from '../components/ReportDetails'
import ReportReview from '../components/ReportReview'
import ReportSteps from '../components/ReportSteps'
import ReportSuccess from '../components/ReportSuccess'

function ReportForm({ onSuccess }) {
  const t = useT()
  // Retries reuse this id. "Report another" mounts a fresh form.
  const [requestId] = useState(() => crypto.randomUUID())
  const [step, setStep] = useState(1)
  const [pin, setPin] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [category, setCategory] = useState('')
  const [details, setDetails] = useState({ title: '', description: '' })
  const [photo, setPhoto] = useState(null)
  const [attempted, setAttempted] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  const chooseLocation = useCallback((point, error) => {
    setPin(point)
    setLocationError(error)
  }, [])

  function goToStep(number) {
    setAttempted(false)
    setMessage('')
    setStep(number)
  }

  function edit(number) {
    // The photo picker is already on the review step.
    if (number === 4) document.getElementById('photo').focus()
    else goToStep(number)
  }

  function next(form) {
    setAttempted(true)
    // Only validated coordinates reach this form from LocationPicker.
    if (step === 1 && !pin) return form.querySelector('#neighborhood').focus()
    if (step === 2 && !category) return form.querySelector('.category-chip').focus()
    if (step === 3) {
      const invalid = reportFields.find((field) => reportFieldError(details[field.name], field))
      if (invalid) return form.elements.namedItem(invalid.name).focus()
    }
    goToStep(step + 1)
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (sending) return
    if (step < 4) next(event.currentTarget)
    else submit(event.currentTarget)
  }

  async function submit(form) {
    setMessage('')
    if (photoError(photo)) return form.elements.photo.focus()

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
      setMessage(err.message)
      setSending(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mx-auto my-6 w-[94%] max-w-2xl space-y-4">
      <h1 className="page-title">{t('Report a problem')}</h1>
      <ReportSteps step={step} />
      {step === 1 && (
        <LocationPicker pin={pin} category={category} onChange={chooseLocation}
          error={locationError || (attempted && !pin && 'Pick a location inside Sarajevo')} />
      )}
      {step === 2 && (
        <div className="glass min-w-0 space-y-5 p-4 sm:p-5">
          {/* Screen readers read the error together with the category buttons. */}
          <fieldset className="min-w-0" aria-labelledby="step-heading"
            aria-describedby={attempted && !category ? 'category-error' : undefined}>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(categories).map(([key, item]) => (
                <CategoryChip key={key} category={item} active={category === key} onClick={() => setCategory(key)} />
              ))}
            </div>
            {attempted && !category && <p id="category-error" role="alert" className="mt-2 text-sm text-coral">{t('Choose a category.')}</p>}
          </fieldset>
          {pin && category && (
            <NearbyReports key={`${pin.lat},${pin.lng},${category}`} pin={pin} category={category} />
          )}
        </div>
      )}
      {step === 3 && (
        <div className="glass p-4 sm:p-5">
          <ReportDetails details={details} onChange={setDetails} attempted={attempted} />
        </div>
      )}
      {/* Keep the native file selection when going back to edit another field. */}
      {(step === 4 || photo) && (
        <div hidden={step !== 4} className="glass space-y-5 p-4 sm:p-5">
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
          {step === 4 && (
            <ReportReview pin={pin} category={category} details={details} photo={photo}
              onEdit={edit} disabled={sending} />
          )}
          {message && <p className="error-box" role="alert">{t(message)}</p>}
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        {step > 1 && (
          <button type="button" className="secondary mr-auto" disabled={sending} onClick={() => goToStep(step - 1)}>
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
  const t = useT()
  const { user, loading, error, sessionEnded } = useAuth()
  const [report, setReport] = useState(null)

  if (loading) return <p role="status" className="p-8">{t('Checking your session…')}</p>
  if (error) return <p role="alert" className="error-box m-8">{t(error)}</p>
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
  return <ReportForm onSuccess={setReport} />
}
