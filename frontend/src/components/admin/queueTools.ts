import type { PublicReport } from '../../types'

export function priority(report: PublicReport, icy: boolean, now: number) {
  if (report.status === 'fixed') return { score: -1, label: 'Fixed', tone: 'lime' }
  let score = 0
  if (report.category === 'icy_roads' && icy) score += 30
  if (report.supporters >= 10) score += 20
  if (now - Date.parse(report.createdAt) >= 7 * 86400000) score += 15
  if (report.history.some(item => item.status === 'fixed')) score += 20
  if (report.category === 'accessibility') score += 15
  // Citizen input informs queue order. Staff still decide what action to take.
  if (report.severity === 'medium') score += 5
  if (report.severity === 'high') score += 15
  if (report.severity === 'critical') score += 25
  const effects = report.accessEffects?.split(',') ?? []
  if (effects.includes('blocked')) score += 10
  if (effects.includes('fall')) score += 10
  if (score >= 50) return { score, label: 'Critical', tone: 'coral' }
  if (score >= 30) return { score, label: 'High', tone: 'amber' }
  if (score >= 15) return { score, label: 'Medium', tone: 'cyan' }
  return { score, label: 'Low', tone: 'light' }
}

// Score each row once. Sorting these rows keeps the API order available when ranking is off.
export function queueRows(reports: PublicReport[], ranked: boolean, icy: boolean, now: number) {
  const rows = reports.map(report => ({ report, priority: priority(report, icy, now) }))
  if (ranked) rows.sort((a, b) => b.priority.score - a.priority.score)
  return rows
}

function cell(value: string | number) {
  // Quoting separates fields. A leading apostrophe also keeps formulas inert in spreadsheets.
  const text = String(value)
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function reportCsv(reports: PublicReport[], icy: boolean, now: number) {
  const rows = reports.map(report => [
    report.code, report.title, report.category, report.neighborhood, report.status,
    report.supporters, report.createdAt, priority(report, icy, now).label,
  ])
  rows.unshift(['Code', 'Title', 'Category', 'Neighborhood', 'Status', 'Supporters', 'Created', 'Priority'])
  return '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')
}

export function downloadCsv(csv: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = 'cityfix-reports.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
