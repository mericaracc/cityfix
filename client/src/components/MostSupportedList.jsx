import { Link } from 'react-router-dom';
import { categoryLabel, districtLabel } from '../constants.js';
import SectionHeading from './SectionHeading.jsx';

// Open reports ranked by "me too" votes, as a numbered list in a card.
export default function MostSupportedList({ issues }) {
  return (
    <section aria-labelledby="supported-heading" className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionHeading id="supported-heading">Most supported</SectionHeading>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">Open reports</span>
      </div>
      {issues.length === 0 ? (
        <p className="mt-3 text-muted">No open reports right now.</p>
      ) : (
        <ol className="mt-2 divide-y divide-rule">
          {issues.map((issue, index) => (
            <li key={issue.id} className="flex items-start gap-3 py-3 last:pb-0">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-sm font-semibold tabular-nums text-gray-700"
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link to={`/issues/${issue.id}`} className="font-medium decoration-signal decoration-2 underline-offset-4 hover:underline">
                  {issue.title}
                </Link>
                <p className="mt-0.5 text-sm text-muted">
                  {districtLabel(issue.district)} · {categoryLabel(issue.category)}
                </p>
              </div>
              {/* The words keep the number clear for screen readers. */}
              <p className="shrink-0 text-right text-xs text-muted">
                <span className="block text-base font-semibold tabular-nums text-ink">{issue.upvotes}</span>
                me too
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
