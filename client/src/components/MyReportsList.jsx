import { Link } from 'react-router-dom';
import { STORAGE_KEYS } from '../constants.js';
import { formatDate } from '../format.js';
import useStoredState from '../hooks/useStoredState.js';

// Reports submitted from this browser (saved by the report form).
// `title` lets the My reports page call this list "Sent from this browser".
export default function MyReportsList({ title = 'My reports' }) {
  const [myReports] = useStoredState(STORAGE_KEYS.myReports, []);

  return (
    <section aria-labelledby="my-reports-heading" className="card p-5">
      <h2 id="my-reports-heading" className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted">Saved in this browser only. Other devices will not show them.</p>
      {myReports.length === 0 ? (
        <p className="mt-4 text-muted">
          You have not reported anything from this browser yet.{' '}
          <Link to="/report" className="link text-ink">
            Report a problem
          </Link>
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-rule border-t border-rule">
          {myReports.map((report) => (
            <li key={report.id} className="flex flex-col gap-1 py-3 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <Link to={`/issues/${report.id}`} className="link">
                {report.title}
              </Link>
              <span className="text-sm text-muted">
                <span className="font-mono font-semibold text-ink">{report.trackingCode}</span>, sent {formatDate(report.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
