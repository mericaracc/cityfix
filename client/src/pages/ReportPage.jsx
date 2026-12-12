import { useT } from '../i18n/LanguageProvider'
import { useCallback, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { createReport } from '../api'
import { useAuth } from '../auth/AuthContext'
import { categories } from '../categories'
import Button from '../components/Button'
import CategoryChip from '../components/CategoryChip'
import LocationPicker from '../components/LocationPicker'
import NearbyReports from '../components/NearbyReports'
import PhotoInput, { photoError } from '../components/PhotoInput'
import ReportDetails, { reportFieldError, reportFields } from '../components/ReportDetails'
import ReportSuccess from '../components/ReportSuccess'

function ReportForm({ onSuccess }) {
  const t = useT()
  // Retries reuse this id. "Report another" mounts a fresh form.
  const [requestId] = useState(() => crypto.randomUUID())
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

  async function submit(event) {
    event.preventDefault()
    if (sending) return
    setAttempted(true)
    setMessage('')

    // Only validated coordinates reach this form from LocationPicker.
    const form = event.currentTarget
    if (!pin) return form.querySelector('#neighborhood').focus()
    if (!category) return form.querySelector('.category-chip').focus()
    const invalid = reportFields.find((field) => reportFieldError(details[field.name], field))
    if (invalid) return form.elements.namedItem(invalid.name).focus()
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
    <form noValidate onSubmit={submit} className="mx-auto my-6 w-[94%] max-w-6xl space-y-5">
      <h1 className="page-title">{t('Report a problem')}</h1>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <LocationPicker pin={pin} category={category} onChange={chooseLocation}
          error={locationError || (attempted && !pin && 'Pick a location inside Sarajevo')} />
        <div className="glass min-w-0 space-y-5 p-4 sm:p-5">
          {/* Screen readers read the error together with the category buttons. */}
          <fieldset className="min-w-0" aria-describedby={attempted && !category ? 'category-error' : undefined}>
            <legend className="section-title">{t('2. Choose a category')}</legend>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.entries(categories).map(([key, item]) => (
                <CategoryChip key={key} category={item} active={category === key} onClick={() => setCategory(key)} />
              ))}
            </div>
            {attempted && !category && <p id="category-error" role="alert" className="mt-2 text-sm text-red-300">{t('Choose a category.')}</p>}
          </fieldset>
          {pin && category && (
            <NearbyReports key={`${pin.lat},${pin.lng},${category}`} pin={pin} category={category} />
          )}
          <ReportDetails details={details} onChange={setDetails} attempted={attempted} />
          <PhotoInput
            name="photo"
            label={t('Photo (optional)')}
            hint={t('Photos are checked by staff before they are public.')}
            file={photo}
            disabled={sending}
            onChange={(file) => {
              setPhoto(file)
              setMessage('')
            }}
          />
          {message && <p className="error-box" role="alert">{t(message)}</p>}
          <Button disabled={sending}>{sending ? t('Sending…') : t('Submit report')}</Button>
        </div>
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
