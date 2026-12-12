import { useLanguage, useT } from '../i18n/LanguageProvider'
import { historyNote } from '../i18n/history'
import { lazy, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getReport } from '../api'
import { categories } from '../categories'
import Button from '../components/Button'
import Field from '../components/Field'
import MeTooButton from '../components/MeTooButton'
import StillBroken from '../components/StillBroken'
import StatusChip from '../components/StatusChip'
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

function Timeline({ history }) {
  const { t, locale } = useLanguage()
  return (
    <section className="glass space-y-5 p-5">
      <h2 className="section-title">{t('Status history')}</h2>
      <ol className="ml-1">
        {history.map(({ status, at, note }, index) => (
          <li key={index} className="relative border-l border-muted/50 pb-6 pl-5 last:border-transparent last:pb-0">
            <span className="absolute -left-1.5 top-2 h-3 w-3 rounded-full bg-muted" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status={status} />
              <time className="text-sm text-muted" dateTime={at}>
                {new Date(at).toLocaleString(locale, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </time>
            </div>
            <p className="mt-2 text-[0.9375rem]">{historyNote(note, t)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function ReportPhoto({ src, title, caption }) {
  const t = useT()
  return (
    <figure>
      {caption && <figcaption className="mb-1.5 text-sm font-semibold">{caption}</figcaption>}
      <img
        src={src}
        alt={t('Photo of: {title}', { title })}
        loading="lazy"
        width="640"
        height="480"
        className="aspect-[4/3] w-full rounded-xl border border-edge bg-night object-contain"
      />
    </figure>
  )
}

function ReportDetail({ code }) {
  const t = useT()
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const heading = useRef(null)

  useEffect(() => {
    getReport(code)
      .then((data) => setReport(data.report))
      .catch((err) => setError(err.message))
  }, [code])

  useEffect(() => {
    if (heading.current) heading.current.focus()
  }, [report?.code, report?.status])

  if (error) return <TrackingForm message={t(error)} />
  if (!report) return <p className="p-8" role="status">{t('Looking up report…')}</p>

  const category = categories[report.category]
  // A reopened report can still have an after photo on the server.
  const afterPhoto = report.status === 'fixed' && report.afterPhoto
  return (
    <article className="mx-auto my-8 grid w-[92%] max-w-5xl items-start gap-5 [overflow-wrap:anywhere] md:grid-cols-[3fr_2fr]">
      <div className="glass min-w-0 space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold tracking-wide text-muted">{report.code}</span>
          <StatusChip status={report.status} />
        </div>
        <h1 ref={heading} tabIndex={-1} className="page-title">{report.title}</h1>
        <p className="text-sm text-slate-300">
          <span className={`font-semibold ${category.color}`}>{t(category.label)}</span> · {report.neighborhood}
        </p>
        <p className="whitespace-pre-wrap">{report.description}</p>
        {(report.photo || afterPhoto) && (
          <div className={report.photo && afterPhoto ? 'grid gap-3 sm:grid-cols-2' : ''}>
            {report.photo && <ReportPhoto src={report.photo} title={report.title} caption={afterPhoto && t('Before')} />}
            {afterPhoto && <ReportPhoto src={afterPhoto} title={report.title} caption={t('After')} />}
          </div>
        )}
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
        <Timeline history={report.history} />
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
