import { Link } from 'react-router-dom';
import { districtLabel } from '../constants.js';
import { formatDate, timeAgo } from '../format.js';
import CategoryTag from './CategoryTag.jsx';
import StatusBadge from './StatusBadge.jsx';
import { HandIcon, PinIcon } from './Icons.jsx';

// One report in the Browse list, as a white card.
// On wide screens it splits into three columns: status | title and place | support and date.
export default function IssueCard({ issue }) {
  return (
    <article className="card relative grid gap-x-6 gap-y-3 p-5 transition-colors hover:border-gray-300 md:grid-cols-12">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:col-span-3 md:flex-col md:items-start">
        <StatusBadge status={issue.status} />
        <CategoryTag category={issue.category} />
      </div>
      <div className="md:col-span-6">
        <h3 className="text-lg font-semibold leading-snug tracking-tight">
          {/* The ::after overlay makes the whole card clickable with one link in the tab order. */}
          <Link to={`/issues/${issue.id}`} className="decoration-signal decoration-2 underline-offset-4 after:absolute after:inset-0 after:rounded-xl hover:underline">
            {issue.title}
          </Link>
        </h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <PinIcon className="h-4 w-4 shrink-0" />
          {districtLabel(issue.district)}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 text-sm text-muted md:col-span-3 md:flex-col md:items-end md:justify-start">
        <span className="inline-flex items-center gap-1.5">
          <HandIcon className="h-4 w-4" />
          Me too: {issue.upvotes}
        </span>
        <time dateTime={issue.createdAt} title={formatDate(issue.createdAt)}>
          {timeAgo(issue.createdAt)}
        </time>
      </div>
    </article>
  );
}
