import type { PublicReport } from '../types'
import { useEffect, useRef } from 'react'
import { categories } from '../categories'
import { useT } from '../i18n/useLanguage'
import StatusChip from './StatusChip'

type ReportInfoProps = { report: PublicReport }

export default function ReportInfo({ report }: ReportInfoProps) {
  const t = useT()
  const category = categories[report.category]
  // Focus the title after a lookup or status change.
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [report.code, report.status])

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold tracking-wide text-muted">{report.code}</span>
        <StatusChip status={report.status} />
      </div>
      <h1 ref={heading} tabIndex={-1} className="page-title">{report.title}</h1>
      <p className="text-sm text-secondary">
        <span className={`font-semibold ${category.color}`}>{t(category.label)}</span> · {report.neighborhood}
      </p>
      <p className="whitespace-pre-wrap">{report.description}</p>
    </>
  )
}
