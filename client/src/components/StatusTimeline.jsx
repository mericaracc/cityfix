import { findStatus } from '../constants.js';
import { formatDate } from '../format.js';
import { StatusIcon } from './Icons.jsx';

// The issue's history as an ordered list, oldest first.
export default function StatusTimeline({ history }) {
  return (
    <ol className="relative ml-3 border-l border-rule">
      {history.map((entry, index) => {
        const status = findStatus(entry.status);
        return (
          <li key={`${entry.at}-${index}`} className="relative mb-6 ml-6 last:mb-0">
            {/* Pull the icon back onto the vertical line: ml-6 (1.5rem) + half the icon (0.75rem) + half the 1px border. */}
            <span
              className={`absolute -left-[2.3rem] top-0 flex h-6 w-6 items-center justify-center rounded-full border ${status.badgeClass}`}
            >
              <StatusIcon status={entry.status} className="h-4 w-4" />
            </span>
            <p className="font-medium">
              {status.label}
              {/* Staff changes record who made them (SPEC v7). */}
              {entry.by && <span className="font-normal text-muted"> by {entry.by}</span>}
            </p>
            {entry.note && <p className="text-muted">{entry.note}</p>}
            <time dateTime={entry.at} className="text-sm tabular-nums text-muted">
              {formatDate(entry.at)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
