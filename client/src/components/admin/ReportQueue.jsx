import { useT } from '../../i18n/LanguageProvider'
import { useState } from 'react'
import useFetch from '../../useFetch'
import { getAdminReports, updateReportStatus } from '../../api'
import { categories } from '../../categories'
import { statuses } from '../../statuses'
import AdminReportRow from './AdminReportRow'
import { useToast } from '../Toast'
import { QueueSkeleton } from '../Skeleton'

const tabs = { '': { label: 'All' }, ...statuses }

export default function ReportQueue({ onUpdated }) {
  const t = useT()
  const showToast = useToast()
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const { data: reports, error, loading, setData: setReports } = useFetch(
    async () => (await getAdminReports({ category })).reports, [category],
  )
  const [editingCode, setEditingCode] = useState(null)
  const [updatedCode, setUpdatedCode] = useState(null)
  const [saving, setSaving] = useState(false)

  // Keep all statuses for this category so the tab counts match the list.
  function reportsFor(key) {
    return key ? reports.filter((report) => report.status === key) : reports
  }

  function edit(code) {
    setEditingCode(code)
    setUpdatedCode(null)
  }

  async function save(changes) {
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

  const visible = reports && reportsFor(status)
  return (
    <section className="mt-8 space-y-4" aria-labelledby="queue-title">
      <h2 className="section-title" id="queue-title" tabIndex={-1}>{t('Report queue')}</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('Filter by status')}>
          {Object.entries(tabs).map(([key, tab]) => (
            <button
              key={key}
              type="button"
              className="secondary gap-2 aria-pressed:border-coral aria-pressed:bg-coral aria-pressed:text-on-accent"
              aria-pressed={status === key}
              disabled={saving}
              onClick={() => {
                edit(null)
                setStatus(key)
              }}
            >
              {t(tab.label)}
              {reports && <span className="text-sm tabular-nums">({reportsFor(key).length})</span>}
            </button>
          ))}
        </div>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <label htmlFor="queue-category" className="text-sm font-semibold">{t('Category')}</label>
          <select
            id="queue-category"
            className="form-input"
            value={category}
            disabled={saving}
            onChange={(event) => {
              edit(null)
              setReports(null)
              setCategory(event.target.value)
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
      {visible?.length === 0 && <p role="status" className="glass p-5">{t('No reports match these filters.')}</p>}
      {visible?.length > 0 && (
        <ul className="space-y-3 lg:space-y-0 lg:divide-y lg:divide-edge lg:rounded-2xl lg:border lg:border-edge lg:bg-panel/80">
          {visible.map((report) => (
            <AdminReportRow
              key={report.code}
              report={report}
              editing={editingCode === report.code}
              updated={updatedCode === report.code}
              saving={saving}
              onToggle={() => edit(editingCode === report.code ? null : report.code)}
              onSave={save}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
