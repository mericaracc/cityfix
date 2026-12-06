import { useState } from 'react';
import { getIssues } from '../api.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import useIssueFilters from '../hooks/useIssueFilters.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IssueFilters from '../components/IssueFilters.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';
import QueueIssueRow from '../components/QueueIssueRow.jsx';

// Staff portal: every report with filters, status changes (with after photo) and delete.
// The top-bar search box lands here as ?q=.
export default function StaffQueuePage() {
  useDocumentTitle('Report queue');
  const { filters, updateFilters, clearFilters, hasFilters } = useIssueFilters();
  const filterKey = JSON.stringify(filters);
  const { data: issues, setData: setIssues, error, loading, reload } = useFetch(() => getIssues(filters), [filterKey]);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState(null);

  // A 401 (session ended) is handled in api.js: the staff guard then sends the user to /login.
  function handleError(err) {
    setMessage('');
    setActionError(err);
  }

  function handleMessage(text) {
    setActionError(null);
    setMessage(text);
  }

  let content;
  if (loading) content = <LoadingMessage>Loading reports…</LoadingMessage>;
  else if (error) content = <ErrorMessage error={error} onRetry={reload} />;
  else if (issues.length === 0) {
    content = (
      <EmptyState title={hasFilters ? 'No reports match these filters' : 'No reports yet'}>
        {hasFilters && <p>Try a different search or clear the filters.</p>}
      </EmptyState>
    );
  } else {
    content = (
      // Wide table: on small screens it scrolls sideways; tabIndex lets keyboard users scroll it.
      // `relative` keeps the screen-reader-only button text inside the scroll box (no page overflow).
      <div role="region" aria-labelledby="queue-table-caption" tabIndex={0} className="card relative overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left">
          <caption id="queue-table-caption" className="px-4 py-4 text-left text-lg font-semibold tracking-tight">
            Reports ({issues.length})
          </caption>
          <thead className="border-y border-rule bg-gray-50 text-xs font-medium uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Report</th>
              <th scope="col" className="px-4 py-3">Current status</th>
              <th scope="col" className="px-4 py-3">New status</th>
              <th scope="col" className="px-4 py-3">Note for the timeline</th>
              <th scope="col" className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {issues.map((issue) => (
              <QueueIssueRow
                key={issue.id}
                issue={issue}
                onUpdated={(updated) => setIssues((list) => list.map((item) => (item.id === updated.id ? updated : item)))}
                onDeleted={(id) => setIssues((list) => list.filter((item) => item.id !== id))}
                onError={handleError}
                onMessage={handleMessage}
              />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Report queue">Update the status of reports, add an after photo when fixed, and remove spam.</PageHeader>
      <IssueFilters filters={filters} onChange={updateFilters} onClear={clearFilters} />
      <p aria-live="polite" className="mb-3 mt-6 min-h-[1.5rem] font-medium text-emerald-800">
        {message}
      </p>
      {actionError && (
        <div className="mb-4">
          <ErrorMessage error={actionError} />
        </div>
      )}
      {content}
    </div>
  );
}
