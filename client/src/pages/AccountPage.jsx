import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyReports } from '../api'
import { useAuth } from '../auth/AuthContext'
import ReportCard from '../components/ReportCard'

export default function AccountPage() {
  const { user } = useAuth()
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyReports()
      .then((data) => setReports(data.reports))
      .catch((err) => setError(err.message))
  }, [])

  return (
    <section className="mx-auto my-8 w-[92%] max-w-2xl space-y-5 [overflow-wrap:anywhere]">
      <h1 className="page-title">Hi, {user.name}</h1>
      <h2 className="section-title">My reports</h2>
      {error && <p role="alert" className="error-box">{error}</p>}
      {!reports && !error && <p role="status">Loading your reports…</p>}
      {reports?.length === 0 && (
        <div className="glass space-y-4 p-5">
          <p>You haven’t reported any problems yet.</p>
          <Link className="primary" to="/report">Report a problem</Link>
        </div>
      )}
      {reports?.length > 0 && (
        <ul className="space-y-3">
          {reports.map((report) => <ReportCard key={report.id} report={report} />)}
        </ul>
      )}
    </section>
  )
}
