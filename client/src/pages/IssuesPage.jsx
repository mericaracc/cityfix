import { Link } from 'react-router-dom';
import { getIssues } from '../api.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import useIssueFilters from '../hooks/useIssueFilters.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IssueCard from '../components/IssueCard.jsx';
import IssueFilters from '../components/IssueFilters.jsx';
import IssuesMap from '../components/IssuesMap.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function IssuesPage() {
  useDocumentTitle('Browse reports');
  const { filters, updateFilters, clearFilters, hasFilters } = useIssueFilters();
  // Only the filters decide what to load.
  const filterKey = JSON.stringify(filters);
  const { data: issues, error, loading, reload } = useFetch(() => getIssues(filters), [filterKey]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="Browse reports">
        Everything Sarajevo residents have reported, and how far each fix has come.
      </PageHeader>

      <IssueFilters filters={filters} onChange={updateFilters} onClear={clearFilters} />

      <section aria-labelledby="results-heading" className="mt-8">
        <h2 id="results-heading" className="sr-only">
          Results
        </h2>
        {/* Announces the new result count after each filter change. */}
        <p aria-live="polite" className="mb-4 text-sm font-medium text-muted">
          {!loading && issues && `${issues.length} ${issues.length === 1 ? 'report' : 'reports'} found`}
        </p>

        {/* The map stays on screen while new filters load (useFetch keeps the old data),
            so it is not rebuilt on every change. The list below is the full alternative. */}
        {issues && !error && (
          <div className="card mb-10 p-5">
            <a href="#report-list" className="link mb-3 inline-block">
              Skip map, go to the list
            </a>
            <IssuesMap issues={issues} label="Map of Sarajevo showing the reports found" />
          </div>
        )}

        {/* tabIndex -1 lets the skip link move keyboard focus to this heading. */}
        <h3 id="report-list" tabIndex={-1} className="mb-4 text-lg font-semibold tracking-tight">
          List of reports
        </h3>
        {loading && <LoadingMessage>Loading reports…</LoadingMessage>}
        {error && <ErrorMessage error={error} onRetry={reload} />}
        {!loading && !error && issues?.length === 0 && (
          <EmptyState title={hasFilters ? 'No reports match these filters' : 'No reports yet'}>
            {hasFilters ? (
              <p>Try a different search or clear the filters.</p>
            ) : (
              <p>
                Be the first to{' '}
                <Link to="/report" className="link">
                  report a problem
                </Link>
                .
              </p>
            )}
          </EmptyState>
        )}
        {!loading && !error && issues?.length > 0 && (
          <ul className="space-y-3">
            {issues.map((issue) => (
              <li key={issue.id}>
                <IssueCard issue={issue} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
