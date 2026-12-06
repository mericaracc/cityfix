import { Link } from 'react-router-dom';
import { getDistrictStatus, getIssues } from '../api.js';
import { districtLabel, findDistrictState } from '../constants.js';
import { formatDate, timeAgo } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { DistrictStateIcon } from '../components/Icons.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

// City status page (SPEC v5 A), in the style of a service "status page":
// one row per district, inside one card, saying whether its reports are being handled in time.

const LIST_LENGTH = 5;

/** One sentence that sums up the whole city, e.g. "2 of 6 districts need attention". */
function citySummary(rows) {
  const needAttention = rows.filter((row) => row.state === 'needs_attention').length;
  if (needAttention === 1) return `1 of ${rows.length} districts needs attention`;
  if (needAttention > 1) return `${needAttention} of ${rows.length} districts need attention`;
  if (rows.every((row) => row.state === 'clear')) return `All ${rows.length} districts are clear`;
  return 'No district needs attention';
}

/** When the issue was marked resolved: the latest history step that set "resolved" (same rule as the server). */
function resolvedAt(issue) {
  return issue.history.findLast((step) => step.status === 'resolved')?.at ?? issue.updatedAt;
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

function DistrictRows({ rows }) {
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

function IssueList({ id, title, issues, dateOf, dateLabel }) {
  return (
    <section aria-labelledby={id} className="card p-5">
      <SectionHeading id={id} className="mb-2">
        {title}
      </SectionHeading>
      {issues.length === 0 ? (
        <p className="text-muted">Nothing here yet.</p>
      ) : (
        <ol className="divide-y divide-rule">
          {issues.map((issue) => (
            <li key={issue.id} className="py-3 last:pb-0">
              <Link to={`/issues/${issue.id}`} className="link">
                {issue.title}
              </Link>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                <StatusBadge status={issue.status} />
                <span>
                  {districtLabel(issue.district)} · {dateLabel}{' '}
                  <time dateTime={dateOf(issue)} title={formatDate(dateOf(issue))}>
                    {timeAgo(dateOf(issue))}
                  </time>
                </span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function RecentActivity() {
  const { data: issues, error, loading, reload } = useFetch(() => getIssues({ sort: 'newest' }), []);
  if (loading) return <LoadingMessage>Loading recent reports…</LoadingMessage>;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const recentlyResolved = issues
    .filter((issue) => issue.status === 'resolved')
    .sort((a, b) => resolvedAt(b).localeCompare(resolvedAt(a)))
    .slice(0, LIST_LENGTH);
  const newlyReported = issues.slice(0, LIST_LENGTH); // already newest first

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <IssueList id="resolved-heading" title="Recently resolved" issues={recentlyResolved} dateOf={resolvedAt} dateLabel="fixed" />
      <IssueList id="new-heading" title="Newly reported" issues={newlyReported} dateOf={(issue) => issue.createdAt} dateLabel="reported" />
    </div>
  );
}

export default function StatusPage() {
  useDocumentTitle('City status');
  const { data: rows, error, loading, reload } = useFetch(getDistrictStatus, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="City status">
        How each Sarajevo district is doing right now. A district needs attention when a report has waited two weeks or
        more without being fixed.
      </PageHeader>
      {loading && <LoadingMessage>Loading district status…</LoadingMessage>}
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {rows && !loading && (
        <section aria-labelledby="districts-heading">
          <h2 id="districts-heading" className="mb-4 text-2xl font-semibold tracking-tight">
            {citySummary(rows)}
          </h2>
          <DistrictRows rows={rows} />
        </section>
      )}
      <RecentActivity />
    </div>
  );
}
