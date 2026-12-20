import DeleteOwnReport from './DeleteOwnReport'
import { Link } from 'react-router'
import { getMyReports } from '../api'
import { useT } from '../i18n/useLanguage'
import useFetch from '../useFetch'
import StatusChip from './StatusChip'
import styles from './YourReports.module.css'

// The newest reports of the signed-in resident, shown above the report form.
export default function YourReports() {
  const t = useT()
  const { data, error, setData } = useFetch(getMyReports, [])
  const reports = data?.reports
  if (error) return <p role="alert" className="error-box">{t(error)}</p>
  if (!reports || reports.length === 0) return null

  return (
    <section className={`glass ${styles.box}`} aria-labelledby="your-reports">
      <div className={styles.header}>
        <h2 id="your-reports" className={styles.title}>{t('Your reports')}</h2>
        <Link className="text-link" to="/account">{t('See all ({count})', { count: reports.length })}</Link>
      </div>
      <ul className={styles.list}>
        {reports.slice(0, 3).map((report) => (
          <li key={report.id} className={styles.item}>
            <Link className={styles.link} to={'/track/' + report.code}>{report.title}</Link>
            <StatusChip status={report.status} />
            <DeleteOwnReport code={report.code} onDeleted={() => setData(current => current && ({
              reports: current.reports.filter(item => item.code !== report.code),
            }))} />
          </li>
        ))}
      </ul>
    </section>
  )
}
