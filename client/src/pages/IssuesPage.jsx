import { Link, useSearchParams } from 'react-router-dom';
import { getIssues } from '../api.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IssueCard from '../components/IssueCard.jsx';
import IssueFilters from '../components/IssueFilters.jsx';
import IssuesMap from '../components/IssuesMap.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';

const FILTER_KEYS = ['q', 'district', 'category', 'status', 'sort'];

export default function IssuesPage() {
  useDocumentTitle('Browse reports');
  // The filters live in the URL, so a filtered list can be bookmarked or shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  if (!filters.sort) filters.sort = 'newest';
  // Only the filters decide what to load.
  const filterKey = JSON.stringify(filters);
  const { data: issues, error, loading, reload } = useFetch(() => getIssues(filters), [filterKey]);

  // Writes changes to the URL; an empty value removes the parameter.
  function updateParams(changes) {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    // replace: filter tweaks should not fill the browser history.
    setSearchParams(next, { replace: true });
  }

  const hasFilters = FILTER_KEYS.some((key) => key !== 'sort' && filters[key]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader number="02" title="Browse reports">
        Everything Sarajevo residents have reported, and how far each fix has come.
      </PageHeader>

      <IssueFilters
        filters={filters}
        onChange={updateParams}
        onClear={() => setSearchParams({}, { replace: true })}
      />

      <section aria-labelledby="results-heading" className="mt-8">
        <h2 id="results-heading" className="sr-only">
          Results
        </h2>
        {/* Announces the new result count after each filter change. */}
        <p aria-live="polite" className="micro mb-4">
          {!loading && issues && `${issues.length} ${issues.length === 1 ? 'report' : 'reports'} found`}
        </p>

        {/* The map stays on screen while new filters load (useFetch keeps the old data),
            so it is not rebuilt on every change. The list below is the full alternative. */}
        {issues && !error && (
          <div className="mb-8">
            <a href="#report-list" className="link mb-3 inline-block">
              Skip map, go to the list
            </a>
            <IssuesMap issues={issues} label="Map of Sarajevo showing the reports found" />
          </div>
        )}

        {/* tabIndex -1 lets the skip link move keyboard focus to this heading. */}
        <h3 id="report-list" tabIndex={-1} className="mb-4 border-t-2 border-ink pt-3 text-xl font-bold tracking-tight">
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
          <ul className="divide-y divide-rule border-b border-ink">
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
