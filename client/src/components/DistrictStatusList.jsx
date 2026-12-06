import { districtLabel, findDistrictState } from '../constants.js';
import { DistrictStateIcon } from './Icons.jsx';

// The district table of the city status page (SPEC v5 A), also used in the staff portal.
// `rows` come from GET /api/stats/districts.

/** One sentence that sums up the whole city, e.g. "2 of 6 districts need attention". */
export function citySummary(rows) {
  const needAttention = rows.filter((row) => row.state === 'needs_attention').length;
  if (needAttention === 1) return `1 of ${rows.length} districts needs attention`;
  if (needAttention > 1) return `${needAttention} of ${rows.length} districts need attention`;
  if (rows.every((row) => row.state === 'clear')) return `All ${rows.length} districts are clear`;
  return 'No district needs attention';
}

function plural(count, word) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function StateBadge({ state }) {
  const { label, badgeClass } = findDistrictState(state);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${badgeClass}`}>
      <DistrictStateIcon state={state} className="h-4 w-4" />
      {label}
    </span>
  );
}

export default function DistrictStatusList({ rows }) {
  return (
    <ul className="card divide-y divide-rule">
      {rows.map((row) => (
        <li key={row.district} className="grid gap-x-6 gap-y-2 p-5 md:grid-cols-12 md:items-center">
          <h3 className="text-lg font-semibold tracking-tight md:col-span-3">{districtLabel(row.district)}</h3>
          <div className="md:col-span-3">
            <StateBadge state={row.state} />
          </div>
          <p className="tabular-nums md:col-span-3">
            <span className="font-medium">{plural(row.unresolved, 'unresolved report')}</span>
            {row.oldestUnresolvedDays !== null && (
              <span className="block text-sm text-muted">oldest waiting {plural(row.oldestUnresolvedDays, 'day')}</span>
            )}
          </p>
          <p className="text-sm tabular-nums text-muted md:col-span-3">{plural(row.resolvedLast30Days, 'report')} fixed in the last 30 days</p>
        </li>
      ))}
    </ul>
  );
}
