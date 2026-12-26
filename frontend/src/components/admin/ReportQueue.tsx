import type { Category, PublicReport, StatusChange } from '../../types'
import { useT } from '../../i18n/useLanguage'
import { useEffect, useState } from 'react'
import useWeather from '../../useWeather'
import { queueRows, reportCsv, downloadCsv } from './queueTools'
import useFetch from '../../useFetch'
import { deleteReport, getAdminReports, updateReportStatus } from '../../api'
import { categories } from '../../categories'
import { statuses } from '../../statuses'
import AdminReportRow from './AdminReportRow'
import { useToast } from '../useToast'
import { QueueSkeleton } from '../Skeleton'
import styles from './ReportQueue.module.css'

const tabs = { '': { label: 'All' }, ...statuses }

type ReportQueueProps = { onUpdated: (report: PublicReport) => void }

async function loadQueue(category: Category | '') {
  return (await getAdminReports({ category })).reports
}

export default function ReportQueue({ onUpdated }: ReportQueueProps) {
  const t = useT()
  const showToast = useToast()
  // Staff see the most urgent problems first; they can switch back to support order.
  const [ranked, setRanked] = useState(true)
  const [now, setNow] = useState(Date.now)
  const weather = useWeather()
  const icy = Boolean(weather?.icyRisk)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const [category, setCategory] = useState<Category | ''>('')
  const [status, setStatus] = useState('')
  const { data: reports, error, loading, setData: setReports } = useFetch(
    loadQueue, undefined, category,
  )
  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [updatedCode, setUpdatedCode] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Keep all statuses for this category so the tab counts match the list.
  function reportsFor(key: string) {
    if (!reports) return []
    return key ? reports.filter((report) => report.status === key) : reports
  }

  function edit(code: string | null) {
    setEditingCode(code)
    setUpdatedCode(null)
  }

  async function save(changes: StatusChange) {
    if (!editingCode || !reports) return
    setSaving(true)
    try {
      const { report } = await updateReportStatus(editingCode, changes)
      const saved = reports.map((item) => item.code === report.code ? report : item)
      setReports(saved)
      // Refresh the server's sort order unless another save or filter replaced this list.
      getAdminReports({ category })
        .then((data) => setReports((current) => current === saved ? data.reports : current))
        .catch(() => {}) // Keep the saved row if the refresh fails.
      // The previous status filter would hide the button that needs focus.
      setStatus('')
      setEditingCode(null)
      setUpdatedCode(report.code)
      showToast(t('{code} moved to {status}', { code: report.code, status: t(statuses[report.status].label) }))
      onUpdated(report)
    } finally {
      setSaving(false)
    }
  }

  async function remove(report: PublicReport) {
    setSaving(true)
    try {
      await deleteReport(report.code)
      setReports((current) => current && current.filter((item) => item.code !== report.code))
      edit(null)
      // The row with the focused button is gone, so move focus to the list heading.
      document.getElementById('queue-title')?.focus()
      showToast(t('Report {code} deleted', { code: report.code }))
      onUpdated(report)
    } finally {
      setSaving(false)
    }
  }

  const visible = queueRows(reportsFor(status), ranked, icy, now)

  function exportVisibleReports() {
    const reportsInOrder = visible.map(row => row.report)
    downloadCsv(reportCsv(reportsInOrder, icy, now))
  }

  return (
    <section className={styles.queue} aria-labelledby="queue-title">
      <h2 className="section-title" id="queue-title" tabIndex={-1}>{t('Report queue')}</h2>
      <div className={styles.filters}>
        <label className={styles.category}>
          <input type="checkbox" checked={ranked} disabled={saving} onChange={e => setRanked(e.target.checked)} />
          {t('Sort by priority')}
        </label>
        <button className="secondary" disabled={!visible.length || saving}
          onClick={exportVisibleReports}>{t('Download CSV')} ({visible.length})</button>
      </div>
      <details>
        <summary>{t('How priority works')}</summary>
        <p>{t('Ice risk on icy roads +30 · 10 or more supporters +20 · Reopened +20 · Seven days old +15 · Accessibility +15')}</p>
        <p>{t('Resident estimates: medium +5, high +15, critical +25, blocked passage +10, fall risk +10. Staff should verify the situation.')}</p>
        <p>{t('Low 0–14 · Medium 15–29 · High 30–49 · Critical 50+')}</p>
        {!weather && <p>{t('Weather unavailable')}</p>}
      </details>
      <div className={styles.filters}>
        <div className={styles.tabs} role="group" aria-label={t('Filter by status')}>
          {Object.entries(tabs).map(([key, tab]) => (
            <button
              key={key}
              type="button"
              className={`secondary ${styles.tab}`}
              aria-pressed={status === key}
              disabled={saving}
              onClick={() => {
                edit(null)
                setStatus(key)
              }}
            >
              {t(tab.label)}
              {reports && <span>({reportsFor(key).length})</span>}
            </button>
          ))}
        </div>
        <div className={styles.category}>
          <label htmlFor="queue-category">{t('Category')}</label>
          <select
            id="queue-category"
            className="form-input"
            value={category}
            disabled={saving}
            onChange={(event) => {
              edit(null)
              setReports(null)
              setCategory(event.target.value as Category | '')
            }}
          >
            <option value="">{t('All categories')}</option>
            {Object.entries(categories).map(([key, item]) => (
              <option key={key} value={key}>{t(item.label)}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <p role="alert" className="error-box">{t(error)}</p>}
      {loading && <QueueSkeleton label={t('Loading reports…')} />}
      {reports && visible.length === 0 && <p role="status" className={`glass ${styles.empty}`}>{t('No reports match these filters.')}</p>}
      {visible.length > 0 && (
        <ul className={styles.list}>
          {visible.map(({ report, priority }) => (
            <AdminReportRow
              key={report.code}
              report={report}
              priority={priority}
              editing={editingCode === report.code}
              updated={updatedCode === report.code}
              saving={saving}
              onToggle={() => edit(editingCode === report.code ? null : report.code)}
              onSave={save}
              onDelete={() => remove(report)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
