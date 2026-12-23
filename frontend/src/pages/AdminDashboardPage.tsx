import type { PublicReport } from '../types'
import { useLanguage, useT } from '../i18n/useLanguage'
import { useState } from 'react'
import useFetch from '../useFetch'
import { getSummary, sendAlert } from '../api'
import { categories } from '../categories'
import { statuses } from '../statuses'
import { Feedback } from '../components/Community'
import PhotoReview from '../components/admin/PhotoReview'
import ReportQueue from '../components/admin/ReportQueue'
import SignOutButton from '../components/SignOutButton'
import { SummarySkeleton } from '../components/Skeleton'
import styles from './AdminDashboardPage.module.css'

function AlertForm() {
  const t = useT()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  return <form className={`glass ${styles.alertForm}`} onSubmit={async e => {
    e.preventDefault()
    if (busy || !message.trim() || !window.confirm(t('Publish this alert to everyone, including guests?'))) return
    setBusy(true)
    setError('')
    try {
      const { sent } = await sendAlert(message.trim())
      setResult(t('Alert sent to {count} accounts.', { count: sent }))
      setMessage('')
    } catch (err) {
      setError(t(err instanceof Error ? err.message : 'CityFix is unavailable. Please try again later.'))
    } finally {
      setBusy(false)
    }
  }}>
    <label htmlFor="broadcast"><strong>{t('Alert')}</strong> · {t('Message everyone')}</label>
    <textarea className="form-input" id="broadcast" rows={2} required maxLength={300}
      disabled={busy} value={message} onChange={e => {
        setMessage(e.target.value); setResult(''); setError('')
      }} />
    <div>
      <small>{message.length}/300</small>
      {result && <span role="status">{result}</span>}
      <button className="primary" disabled={busy || !message.trim()}>{t('Send alert')}</button>
    </div>
    {error && <p role="alert" className="error-box">{error}</p>}
  </form>
}

type SummaryCardProps = {
  title: string
  counts: Record<string, number>
  labels: Record<string, { label: string; tone: string }>
}

function SummaryCard({ title, counts, labels }: SummaryCardProps) {
  const { t, locale } = useLanguage()
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
  const rows = Object.entries(labels).map(([key, { label, tone }]) => {
    const count = counts[key] ?? 0
    return { key, label, tone, count, share: total ? count / total : 0 }
  })
  // Use exact shares for the ring. Round only the displayed percentages.
  let offset = 0
  const segments = rows.map(({ tone, share }) => {
    const start = offset
    offset += share * 100
    return `rgb(var(--${tone})) ${start}% ${offset}%`
  })
  return (
    <section className={`glass ${styles.card}`}>
      <h2>{title}</h2>
      <div className={styles.ring} style={{ backgroundImage: total ? `conic-gradient(${segments.join(',')})` : undefined }}>
        <strong><span className="visually-hidden">{t('Total')} </span>{total.toLocaleString(locale)}</strong>
      </div>
      <dl className={styles.counts}>
        {rows.map(({ key, label, tone, count, share }) => (
          <div key={key}>
            <dt><span data-tone={tone} />{t(label)}</dt>
            <dd>{count.toLocaleString(locale)} <span>{percent.format(share)}</span></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function AdminDashboardPage() {
  const t = useT()
  const [lastUpdate, setLastUpdate] = useState<PublicReport | null>(null)
  const { data: summary, error, loading } = useFetch(getSummary, lastUpdate)

  const users = { residents: { label: 'Residents', tone: 'cyan' }, admins: { label: 'Admins', tone: 'violet' } }

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <h1 className="page-title">{t('Admin dashboard')}</h1>
        <SignOutButton mobile />
      </div>
      <AlertForm />
      {error && <p className="error-box" role="alert">{t(error)}</p>}
      {loading && <SummarySkeleton label={t('Loading summary…')} />}
      {summary && (
        <div className={styles.summary}>
          <SummaryCard title={t('Reports by status')} counts={summary.counts.byStatus} labels={statuses} />
          <SummaryCard title={t('Reports by category')} counts={summary.counts.byCategory} labels={categories} />
          <SummaryCard title={t('Users')} counts={summary.users} labels={users} />
        </div>
      )}
      <Feedback key={lastUpdate?.code + String(lastUpdate?.status)} />
      <PhotoReview count={summary?.photosToReview ?? 0} onUpdated={setLastUpdate} />
      <ReportQueue onUpdated={setLastUpdate} />
    </div>
  )
}
