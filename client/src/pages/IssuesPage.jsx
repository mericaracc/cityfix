import { Link, useSearchParams } from 'react-router-dom';
import { getIssues } from '../api.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import IssueCard from '../components/IssueCard.jsx';
import IssueFilters from '../components/IssueFilters.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';

const FILTER_KEYS = ['q', 'district', 'category', 'status', 'sort'];

export default function IssuesPage() {
  useDocumentTitle('Browse reports');
  // The filters live in the URL, so a filtered list can be bookmarked or shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  if (!filters.sort) filters.sort = 'newest';

  const queryString = searchParams.toString();
  const { data: issues, error, loading, reload } = useFetch(() => getIssues(filters), [queryString]);

  function updateFilters(changes) {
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
      <PageHeader title="Browse reports">
        Everything Riverside residents have reported, and how far each fix has come.
      </PageHeader>

      <IssueFilters filters={filters} onChange={updateFilters} onClear={() => setSearchParams({}, { replace: true })} />

      <section aria-labelledby="results-heading" className="mt-8">
        <h2 id="results-heading" className="sr-only">
          Results
        </h2>
        {/* Announces the new result count after each filter change. */}
        <p aria-live="polite" className="mb-4 font-semibold text-slate-700">
          {!loading && issues && `${issues.length} ${issues.length === 1 ? 'report' : 'reports'} found`}
        </p>

        {loading && <LoadingMessage>Loading reports…</LoadingMessage>}
        {error && <ErrorMessage error={error} onRetry={reload} />}
        {!loading && !error && issues?.length === 0 && (
          <EmptyState title={hasFilters ? 'No reports match these filters' : 'No reports yet'}>
            {hasFilters ? (
              <p>Try a different search or clear the filters.</p>
            ) : (
              <p>
                Be the first to{' '}
                <Link to="/report" className="font-semibold text-teal-800 underline underline-offset-4">
                  report a problem
                </Link>
                .
              </p>
            )}
          </EmptyState>
        )}
        {!loading && !error && issues?.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
