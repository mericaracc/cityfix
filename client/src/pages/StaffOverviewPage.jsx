import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getIssues, getStats } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { CATEGORIES, STATUSES } from '../constants.js';
import { formatPercent } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import BarPanel from '../components/BarPanel.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { CategoryIcon, StatusIcon } from '../components/Icons.jsx';
import IssuesMap from '../components/IssuesMap.jsx';
import KeyNumber from '../components/KeyNumber.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import MostSupportedList from '../components/MostSupportedList.jsx';
import NeedsActionRow from '../components/NeedsActionRow.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import StatBar from '../components/StatBar.jsx';

// Staff portal home (SPEC v7): numbers, map, rankings and the reports that need action.

// How many rows the "Needs action" table shows; the queue has the rest.
const NEEDS_ACTION_ROWS = 10;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function KeyNumbers({ stats }) {
  const waiting = (stats.byStatus.open ?? 0) + (stats.byStatus.in_progress ?? 0);
  const median = stats.medianDaysToResolve;
  return (
    <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KeyNumber label="Problems reported" value={stats.total} detail={`${stats.newThisWeek} new this week`} />
      <KeyNumber label="Waiting to be fixed" value={waiting} detail={`${stats.byStatus.in_progress ?? 0} being fixed now`} />
      <KeyNumber
        label="Resolution rate"
        value={formatPercent(stats.resolutionRate)}
        detail={`${stats.byStatus.resolved ?? 0} of ${stats.total} resolved`}
      />
      <KeyNumber
        label="Median time to fix"
        value={median === null ? 'No fixes yet' : `${median} ${median === 1 ? 'day' : 'days'}`}
        detail={`${formatPercent(stats.resolvedWithin7DaysRate)} fixed within a week`}
      />
    </dl>
  );
}

function StatusAndCategoryBars({ stats }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <BarPanel id="by-status-heading" title="By status">
        {STATUSES.map((status) => (
          <StatBar
            key={status.id}
            label={status.label}
            icon={<StatusIcon status={status.id} className="h-5 w-5" />}
            count={stats.byStatus[status.id] ?? 0}
            total={stats.total}
            barClass={status.barClass}
          />
        ))}
      </BarPanel>
      <BarPanel id="by-category-heading" title="By category">
        {CATEGORIES.map((category) => (
          <StatBar
            key={category.id}
            label={category.label}
            icon={<CategoryIcon category={category.id} className="h-5 w-5 text-muted" />}
            count={stats.byCategory[category.id] ?? 0}
            total={stats.total}
            barClass="bg-signal"
          />
        ))}
      </BarPanel>
    </div>
  );
}

function NeedsActionTable({ issues, onChanged, onError }) {
  return (
    <section aria-labelledby="needs-action-heading" className="card">
      <div className="flex flex-wrap items-end justify-between gap-2 p-5">
        <div>
          <SectionHeading id="needs-action-heading">Needs action</SectionHeading>
          <p className="text-sm text-muted">
            Unresolved reports, oldest first. Waiting 14 days or more is marked overdue.
          </p>
        </div>
        <Link to="/staff/queue?sort=oldest" className="link text-sm">
          Open the full report queue
        </Link>
      </div>
      {issues.length === 0 ? (
        <p className="border-t border-rule p-5 text-muted">Nothing is waiting. Every report is resolved or rejected.</p>
      ) : (
        // Wide table: on small screens it scrolls sideways; tabIndex lets keyboard users scroll it.
        // `relative` keeps the screen-reader-only button text inside the scroll box (no page overflow).
        <div role="region" aria-labelledby="needs-action-heading" tabIndex={0} className="relative overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left">
            <thead className="border-y border-rule bg-gray-50 text-xs font-medium uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Report</th>
                <th scope="col" className="px-4 py-3">District</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Support</th>
                <th scope="col" className="px-4 py-3">Waiting</th>
                <th scope="col" className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {issues.map((issue) => (
                <NeedsActionRow key={issue.id} issue={issue} onChanged={onChanged} onError={onError} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function StaffOverviewPage() {
  useDocumentTitle('Staff overview');
  const { user } = useAuth();
  const issuesRequest = useFetch(() => getIssues({ sort: 'oldest' }), []);
  const statsRequest = useFetch(getStats, []);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState(null);
  const messageRef = useRef(null);

  const issues = issuesRequest.data;
  const stats = statsRequest.data;
  const firstName = user.name.split(' ')[0];

  // After a status change: say what happened, then reload the numbers and the table.
  // The clicked button may be gone, so focus moves to the message instead of being lost.
  function handleChanged(text) {
    setActionError(null);
    setMessage(text);
    messageRef.current?.focus();
    issuesRequest.reload();
    statsRequest.reload();
  }

  function handleError(err) {
    setMessage('');
    setActionError(err);
  }

  // Sections are drawn as soon as their data exists, so a reload keeps the old data on screen.
  const unresolved = issues?.filter((issue) => issue.status === 'open' || issue.status === 'in_progress') ?? [];
  const mostSupported = (issues ?? [])
    .filter((issue) => issue.status === 'open')
    .sort((a, b) => b.upvotes - a.upvotes)
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          {greeting()}, {firstName}
        </h1>
        <p className="mt-1 text-muted">Here is what needs your attention today.</p>
      </div>

      {statsRequest.error && <ErrorMessage error={statsRequest.error} onRetry={statsRequest.reload} />}
      {!stats && statsRequest.loading && <LoadingMessage>Loading city numbers…</LoadingMessage>}
      {stats && <KeyNumbers stats={stats} />}

      {issuesRequest.error && <ErrorMessage error={issuesRequest.error} onRetry={issuesRequest.reload} />}
      {!issues && issuesRequest.loading && <LoadingMessage>Loading reports…</LoadingMessage>}
      {issues && (
        <div className="grid gap-6 xl:grid-cols-3">
          <section aria-labelledby="staff-map-heading" className="card p-5 xl:col-span-2">
            <SectionHeading id="staff-map-heading" className="mb-1">
              Reports across Sarajevo
            </SectionHeading>
            <IssuesMap issues={issues} label="Map of Sarajevo showing all reports" />
          </section>
          <MostSupportedList issues={mostSupported} />
        </div>
      )}

      {stats && <StatusAndCategoryBars stats={stats} />}

      {/* tabIndex -1: focus lands here after a status change. */}
      <p ref={messageRef} tabIndex={-1} aria-live="polite" className="min-h-[1.5rem] font-medium text-emerald-800 focus:outline-none">
        {message}
      </p>
      {actionError && <ErrorMessage error={actionError} />}
      {issues && (
        <NeedsActionTable issues={unresolved.slice(0, NEEDS_ACTION_ROWS)} onChanged={handleChanged} onError={handleError} />
      )}
    </div>
  );
}
