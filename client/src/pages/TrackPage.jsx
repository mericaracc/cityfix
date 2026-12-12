import { useT } from '../i18n/LanguageProvider'
import { lazy, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getReport } from '../api'
import useFetch from '../useFetch'
import Button from '../components/Button'
import Field from '../components/Field'
import MeTooButton from '../components/MeTooButton'
import ReportHistory from '../components/ReportHistory'
import ReportInfo from '../components/ReportInfo'
import ReportPhotos from '../components/ReportPhotos'
import { TrackingSkeleton } from '../components/Skeleton'
import StillBroken from '../components/StillBroken'
import MapSlot from '../map/MapSlot'

// ReportMap is a named export, so lazy() gets it wrapped as the module's default.
const ReportMap = lazy(() => import('../components/CityMap').then((m) => ({ default: m.ReportMap })))

const codeFormat = /^CF-[A-Z0-9]{6}$/i

function TrackingForm({ message }) {
  const t = useT()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  function track(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.code
    const code = input.value.trim()
    if (!codeFormat.test(code)) {
      setError('Enter CF- followed by six letters or digits.')
      input.focus()
      return
    }
    navigate('/track/' + code.toUpperCase())
  }

  return (
    <section className="page-panel">
      <h1>{t('Track a report')}</h1>
      {message && <p className="error-box" role="alert">{message}</p>}
      <form className="space-y-4" noValidate onSubmit={track}>
        <Field name="code" label={t('Tracking code')} hint={t('Format: CF-XXXXXX')} error={error} />
        <Button>{t('Track report')}</Button>
      </form>
    </section>
  )
}

function ReportDetail({ code }) {
  const t = useT()
  const { data: report, error, loading, setData: setReport } = useFetch(
    async () => (await getReport(code)).report, [code],
  )

  if (error) return <TrackingForm message={t(error)} />
  if (loading) return <TrackingSkeleton label={t('Looking up report…')} />

  return (
    <article className="mx-auto my-8 grid w-[92%] max-w-5xl items-start gap-5 [overflow-wrap:anywhere] md:grid-cols-[3fr_2fr]">
      <div className="glass min-w-0 space-y-4 p-5">
        <ReportInfo report={report} />
        <ReportPhotos report={report} />
        <div className="flex flex-wrap items-center gap-2 empty:hidden">
          <MeTooButton report={report} />
        </div>
        <StillBroken report={report} onUpdate={setReport} />
        <section aria-label={t('Report location in {neighborhood}', { neighborhood: report.neighborhood })} className="isolate h-64 overflow-hidden rounded-xl border border-edge">
          <MapSlot message={t('Map unavailable — {neighborhood}', { neighborhood: report.neighborhood })}>
            <ReportMap report={report} />
          </MapSlot>
        </section>
      </div>
      <div className="min-w-0 space-y-5">
        <ReportHistory history={report.history} />
        <Link className="text-link inline-block text-[0.9375rem]" to="/track">{t('Track another report')}</Link>
      </div>
    </article>
  )
}

export default function TrackPage() {
  const t = useT()
  const { code } = useParams()
  const location = useLocation()
  if (!code) return <TrackingForm />
  if (!codeFormat.test(code)) return <TrackingForm message={t('No report with this tracking code')} />
  // Remount on each lookup so the same code can be retried after a network error.
  return <ReportDetail key={location.key} code={code} />
}
