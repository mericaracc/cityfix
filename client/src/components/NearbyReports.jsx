import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNearbyIssues } from '../api.js';
import { formatDistance } from '../format.js';
import StatusBadge from './StatusBadge.jsx';
import UpvoteButton from './UpvoteButton.jsx';

// Wait this long after the pin stops moving before asking the server,
// so dragging the pin around sends one request instead of many.
const DEBOUNCE_MS = 400;

// "Already reported near this spot": open reports close to the pin on the report form.
// People can support one of them with "Me too" instead of filing a duplicate,
// or ignore the list and send their own report.
export default function NearbyReports({ location }) {
  const [issues, setIssues] = useState([]);

  useEffect(() => {
    if (!location) {
      setIssues([]);
      return undefined;
    }
    // `cancelled` stops an answer for an old pin from overwriting the list for the new one.
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const found = await getNearbyIssues(location);
        if (!cancelled) setIssues(found);
      } catch {
        // Only a helpful hint: if it fails, the form still works, so show nothing.
        if (!cancelled) setIssues([]);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [location]);

  function handleUpvoted(id, upvotes) {
    setIssues((list) => list.map((issue) => (issue.id === id ? { ...issue, upvotes } : issue)));
  }

  // The live region is always on the page, so screen readers announce the panel when it appears.
  return (
    <div aria-live="polite">
      {issues.length > 0 && (
        <section aria-labelledby="nearby-heading" className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
          <h2 id="nearby-heading" className="text-lg font-bold">
            Already reported near this spot
          </h2>
          <p className="mt-1 text-slate-700">
            Is it the same problem? Say &quot;Me too&quot; to support it. If not, you can still send your own report below.
          </p>
          <ul className="mt-4 space-y-4">
            {issues.map((issue) => (
              <li key={issue.id} className="rounded-lg border border-amber-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="font-semibold">{issue.title}</h3>
                  <StatusBadge status={issue.status} />
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {formatDistance(issue.distance)}.{' '}
                  <Link to={`/issues/${issue.id}`} className="font-semibold text-teal-800 underline underline-offset-4">
                    View<span className="sr-only"> {issue.title}</span>
                  </Link>
                </p>
                <div className="mt-3">
                  <UpvoteButton
                    issueId={issue.id}
                    issueTitle={issue.title}
                    upvotes={issue.upvotes}
                    onUpvoted={(upvotes) => handleUpvoted(issue.id, upvotes)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
