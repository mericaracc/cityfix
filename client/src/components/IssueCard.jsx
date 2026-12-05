import { Link } from 'react-router-dom';
import { districtLabel } from '../constants.js';
import { formatDate, timeAgo } from '../format.js';
import CategoryTag from './CategoryTag.jsx';
import StatusBadge from './StatusBadge.jsx';
import { HandIcon, PinIcon } from './Icons.jsx';

export default function IssueCard({ issue }) {
  return (
    <article className="card relative flex h-full flex-col gap-3 p-5 hover:border-teal-600">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CategoryTag category={issue.category} />
        <StatusBadge status={issue.status} />
      </div>
      <h3 className="text-lg font-bold leading-snug">
        {/* The ::after overlay makes the whole card clickable with one link in the tab order. */}
        <Link to={`/issues/${issue.id}`} className="after:absolute after:inset-0 after:rounded-2xl hover:text-teal-800">
          {issue.title}
        </Link>
      </h3>
      <p className="flex items-center gap-1.5 text-sm text-slate-600">
        <PinIcon className="h-4 w-4 shrink-0" />
        {districtLabel(issue.district)}
      </p>
      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-sm text-slate-600">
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
