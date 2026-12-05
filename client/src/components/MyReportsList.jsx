import { Link } from 'react-router-dom';
import { STORAGE_KEYS } from '../constants.js';
import { formatDate } from '../format.js';
import useStoredState from '../hooks/useStoredState.js';

// Reports submitted from this browser (saved by the report form).
export default function MyReportsList() {
  const [myReports] = useStoredState(STORAGE_KEYS.myReports, []);

  return (
    <section aria-labelledby="my-reports-heading">
      <h2 id="my-reports-heading" className="text-xl font-bold">
        My reports
      </h2>
      <p className="mt-1 text-sm text-slate-600">Saved in this browser only. Other devices will not show them.</p>
      {myReports.length === 0 ? (
        <p className="mt-4 text-slate-700">
          You have not reported anything from this browser yet.{' '}
          <Link to="/report" className="font-semibold text-teal-800 underline underline-offset-4">
            Report a problem
          </Link>
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {myReports.map((report) => (
            <li key={report.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
              <Link to={`/issues/${report.id}`} className="font-semibold text-teal-800 underline-offset-4 hover:underline">
                {report.title}
              </Link>
              <span className="text-sm text-slate-600">
                <span className="font-mono font-semibold text-ink">{report.trackingCode}</span>, sent {formatDate(report.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
