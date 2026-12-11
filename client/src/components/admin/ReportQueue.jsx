import { useEffect, useState } from 'react'
import { getAdminReports, updateReportStatus } from '../../api'
import { categories } from '../../categories'
import { statuses } from '../StatusChip'
import AdminReportRow from './AdminReportRow'

const tabs = { '': { label: 'All' }, ...statuses }

export default function ReportQueue({ onUpdated }) {
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')
  const [editingCode, setEditingCode] = useState(null)
  const [updatedCode, setUpdatedCode] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    setReports(null)
    setError('')
    getAdminReports({ category })
      .then((data) => { if (active) setReports(data.reports) })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }, [category])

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
      setReports((current) => current.map((item) => item.code === report.code ? report : item))
      // The previous status filter would hide the button that needs focus.
      setStatus('')
      setEditingCode(null)
      setUpdatedCode(report.code)
      onUpdated(report)
    } finally {
      setSaving(false)
    }
  }

  const visible = reports && reportsFor(status)
  return (
    <section className="mt-8 space-y-4" aria-labelledby="queue-title">
      <h2 className="section-title" id="queue-title">Report queue</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {Object.entries(tabs).map(([key, tab]) => (
            <button
              key={key}
              type="button"
              className="secondary gap-2 aria-pressed:border-coral aria-pressed:bg-coral aria-pressed:text-night"
              aria-pressed={status === key}
              disabled={saving}
              onClick={() => {
                edit(null)
                setStatus(key)
              }}
            >
              {tab.label}
              {reports && <span className="text-sm tabular-nums">({reportsFor(key).length})</span>}
            </button>
          ))}
        </div>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <label htmlFor="queue-category" className="text-sm font-semibold">Category</label>
          <select
            id="queue-category"
            className="form-input"
            value={category}
            disabled={saving}
            onChange={(event) => {
              edit(null)
              setCategory(event.target.value)
            }}
          >
            <option value="">All categories</option>
            {Object.entries(categories).map(([key, item]) => (
              <option key={key} value={key}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <p role="alert" className="error-box">{error}</p>}
      {!reports && !error && <p role="status">Loading reports…</p>}
      {visible?.length === 0 && <p role="status" className="glass p-5">No reports match these filters.</p>}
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
