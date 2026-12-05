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

const VIEWS = [
  { id: 'list', label: 'List' },
  { id: 'map', label: 'Map' },
];

// Two toggle buttons; aria-pressed tells screen readers which one is active.
function ViewToggle({ view, onChange }) {
  return (
    <div role="group" aria-label="Show reports as" className="inline-flex gap-1 rounded-xl border border-slate-300 bg-white p-1">
      {VIEWS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={view === option.id}
          onClick={() => onChange(option.id)}
          className={`rounded-lg px-4 py-1.5 font-semibold ${
            view === option.id ? 'bg-teal-700 text-white' : 'text-slate-700 hover:text-teal-800'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function IssuesPage() {
  useDocumentTitle('Browse reports');
  // The filters live in the URL, so a filtered list can be bookmarked or shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  if (!filters.sort) filters.sort = 'newest';
  // The list is the default view and the accessible alternative to the map.
  const view = searchParams.get('view') === 'map' ? 'map' : 'list';

  // Only the filters decide what to load, so switching list/map does not reload.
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
      <PageHeader title="Browse reports">
        Everything Sarajevo residents have reported, and how far each fix has come.
      </PageHeader>

      <IssueFilters
        filters={filters}
        onChange={updateParams}
        onClear={() => setSearchParams(view === 'map' ? { view } : {}, { replace: true })}
      />

      <section aria-labelledby="results-heading" className="mt-8">
        <h2 id="results-heading" className="sr-only">
          Results
        </h2>
        {/* Announces the new result count after each filter change. */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="font-semibold text-slate-700">
            {!loading && issues && `${issues.length} ${issues.length === 1 ? 'report' : 'reports'} found`}
          </p>
          {/* 'list' is the default, so it is removed from the URL rather than written. */}
          <ViewToggle view={view} onChange={(next) => updateParams({ view: next === 'map' ? 'map' : '' })} />
        </div>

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
        {!loading && !error && issues?.length > 0 && view === 'map' && (
          <IssuesMap issues={issues} onShowList={() => updateParams({ view: '' })} />
        )}
        {!loading && !error && issues?.length > 0 && view === 'list' && (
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
