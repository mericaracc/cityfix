import { useEffect, useRef } from 'react'
import { categories } from '../categories'
import { useT } from '../i18n/LanguageProvider'
import StatusChip from './StatusChip'

export default function ReportInfo({ report }) {
  const t = useT()
  const category = categories[report.category]
  const heading = useRef(null)

  useEffect(() => {
    heading.current.focus()
  }, [report.code, report.status])

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold tracking-wide text-muted">{report.code}</span>
        <StatusChip status={report.status} />
      </div>
      <h1 ref={heading} tabIndex={-1} className="page-title">{report.title}</h1>
      <p className="text-sm text-slate-300">
        <span className={`font-semibold ${category.color}`}>{t(category.label)}</span> · {report.neighborhood}
      </p>
      <p className="whitespace-pre-wrap">{report.description}</p>
    </>
  )
}
