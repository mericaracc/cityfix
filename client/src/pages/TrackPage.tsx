import { useT } from '../i18n/useLanguage'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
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
import { ReportMap } from '../components/CityMap'

const codeFormat = /^CF-[A-Z0-9]{6}$/i

type TrackingFormProps = { message?: string; onRetry?: () => void }

function TrackingForm({ message, onRetry }: TrackingFormProps) {
  const t = useT()
  const navigate = useNavigate()
  const { code: currentCode } = useParams()
  const [error, setError] = useState('')

  function track(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = event.currentTarget.querySelector<HTMLInputElement>('#code')
    if (!input) return
    const code = input.value.trim().toUpperCase()
    if (!codeFormat.test(code)) {
      setError('Enter CF- followed by six letters or digits.')
      input.focus()
      return
    }
    if (code === currentCode && onRetry) onRetry()
    else navigate('/track/' + code)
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

type ReportDetailProps = { code: string }

function ReportDetail({ code }: ReportDetailProps) {
  const t = useT()
  const [attempt, setAttempt] = useState(0)
  const { data: report, error, setData: setReport } = useFetch(
    async () => (await getReport(code)).report, [code, attempt],
  )

  if (error) return <TrackingForm message={t(error)} onRetry={() => setAttempt(n => n + 1)} />
  if (!report) return <TrackingSkeleton label={t('Looking up report…')} />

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
          <ReportMap report={report} />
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
  if (!code) return <TrackingForm />
  if (!codeFormat.test(code)) return <TrackingForm message={t('No report with this tracking code')} />
  return <ReportDetail key={code} code={code} />
}
