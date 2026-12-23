import LineIcon from '../components/LineIcon'
import type { Support } from '../types'
import { useT } from '../i18n/useLanguage'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getReport } from '../api'
import useFetch from '../useFetch'
import Button from '../components/Button'
import Field from '../components/Field'
import MeTooButton from '../components/MeTooButton'
import ReportHistory from '../components/ReportHistory'
import DeleteOwnReport from '../components/DeleteOwnReport'
import ReportInfo from '../components/ReportInfo'
import ReportPhotos from '../components/ReportPhotos'
import { TrackingSkeleton } from '../components/Skeleton'
import { RepairRating } from '../components/Community'
import StillBroken from '../components/StillBroken'
import { ReportMap } from '../components/CityMap'
import styles from './TrackPage.module.css'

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
      <form className={styles.form} noValidate onSubmit={track}>
        <Field name="code" label={t('Tracking code')} hint={t('Format: CF-XXXXXX')} error={error} />
        <Button>{t('Track report')}</Button>
      </form>
      <ol className={styles.steps}>
        <li><LineIcon name="reports" />{t('Enter your code')}</li>
        <li><LineIcon name="search" />{t('Check status')}</li>
        <li><LineIcon name="history" />{t('Review updates')}</li>
      </ol>
    </section>
  )
}

type ReportDetailProps = { code: string }

function ReportDetail({ code }: ReportDetailProps) {
  const t = useT()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(0)
  const { data: report, error, setData: setReport } = useFetch(
    loadReport, attempt, code,
  )

  if (error) return <TrackingForm message={t(error)} onRetry={() => setAttempt(n => n + 1)} />
  if (!report) return <TrackingSkeleton label={t('Looking up report…')} />

  function syncSupport(_: string, support: Support) {
    setReport(current => current && ({ ...current, ...support }))
  }

  return (
    <article className={styles.report}>
      <div className={`glass ${styles.details}`}>
        <ReportInfo report={report} />
        <ReportPhotos report={report} />
        <div className={styles.support}>
          <MeTooButton report={report} onSupportChange={syncSupport} />
          {report.isMine && <DeleteOwnReport code={report.code} onDeleted={() => navigate('/report', { replace: true })} />}
        </div>
        {report.isMine && report.status === 'fixed' && <RepairRating code={report.code} />}
        <StillBroken report={report} onUpdate={setReport} />
        <section aria-label={t('Report location in {neighborhood}', { neighborhood: report.neighborhood })} className={styles.map}>
          <ReportMap report={report} onSupportChange={syncSupport} />
        </section>
      </div>
      <div className={styles.timeline}>
        <ReportHistory history={report.history} />
        <Link className={`text-link ${styles.another}`} to="/track">{t('Track another report')}</Link>
      </div>
    </article>
  )
}

async function loadReport(code: string) {
  return (await getReport(code)).report
}

export default function TrackPage() {
  const t = useT()
  const { code } = useParams()
  if (!code) return <TrackingForm />
  if (!codeFormat.test(code)) return <TrackingForm message={t('No report with this tracking code')} />
  return <ReportDetail key={code} code={code} />
}
