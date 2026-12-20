import { ImpactSummary } from './ReportImpact'
import type { PublicReport } from '../types'
import { useEffect, useRef } from 'react'
import { categories } from '../categories'
import { useT } from '../i18n/useLanguage'
import StatusChip from './StatusChip'
import styles from './ReportInfo.module.css'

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
      <div className={styles.header}>
        <span className={styles.code}>{report.code}</span>
        <StatusChip status={report.status} />
      </div>
      <h1 ref={heading} tabIndex={-1} className="page-title">{report.title}</h1>
      <p className={styles.location}>
        <span data-tone={category.tone}>{t(category.label)}</span> · {report.neighborhood}
      </p>
      <p className={styles.description}>{report.description}</p>
      <ImpactSummary value={report} />
    </>
  )
}
