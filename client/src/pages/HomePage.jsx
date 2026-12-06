import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getIssues, getStats } from '../api.js';
import { CATEGORIES, categoryLabel, districtLabel } from '../constants.js';
import { formatPercent } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { CategoryIcon } from '../components/Icons.jsx';
import IssuesMap from '../components/IssuesMap.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import UpvoteButton from '../components/UpvoteButton.jsx';

// Resident home page (SPEC v7, citizen mockup): hero with the live map, categories,
// the most supported open reports, how it works and the city in numbers.

const STEPS = [
  {
    title: 'Report it',
    text: 'Pick a category, add the address and, if you like, a map pin and a photo. No account needed.',
  },
  {
    title: 'Keep your code',
    text: 'You get a tracking code like CF-7K2Q9M. Neighbours can say "me too" to raise its priority.',
  },
  {
    title: 'Watch it get fixed',
    text: 'City staff update the status from open to in progress to resolved, with a photo when it is done.',
  },
];

// "Already reported?" box: sends the code to the Track page, which looks it up.
function TrackForm() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = code.trim();
    navigate(trimmed ? `/track?code=${encodeURIComponent(trimmed)}` : '/track');
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 max-w-md">
      <label htmlFor="home-tracking-code" className="label">
        Already reported? Enter your tracking code
      </label>
      <div className="flex gap-2">
        <input
          id="home-tracking-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="CF-XXXXXX"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="input font-mono"
        />
        <button type="submit" className="btn-secondary shrink-0">
          Track
        </button>
      </div>
    </form>
  );
}

function Hero({ issues, issuesError, stats }) {
  return (
    <section aria-labelledby="hero-heading" className="hero-band border-b border-rule bg-gradient-to-b from-red-50 to-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          {stats && (
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-3 py-1 text-sm font-medium text-signal-dark">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-signal" />
              {stats.newThisWeek} new {stats.newThisWeek === 1 ? 'report' : 'reports'} this week · {stats.byStatus.resolved ?? 0} fixed so far
            </p>
          )}
          <h1 id="hero-heading" className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            See something broken in Sarajevo? <span className="text-signal">Tell the city.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Potholes, overflowing bins, dark streets and blocked ramps. Report it in a minute, no account needed, and follow
            it until it is fixed.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/report" className="btn-primary">
              Report a problem
            </Link>
            <Link to="/issues" className="btn-secondary">
              Browse reports
            </Link>
          </div>
          <TrackForm />
        </div>

        <div className="card min-w-0 p-5">
          <h2 className="mb-1 text-lg font-semibold tracking-tight">Live reports across the city</h2>
          {issues && <IssuesMap issues={issues} label="Map of Sarajevo showing all reports" />}
          {!issues && !issuesError && <LoadingMessage>Loading the map…</LoadingMessage>}
          {issuesError && <p className="py-10 text-muted">The map is unavailable right now.</p>}
        </div>
      </div>
    </section>
  );
}

function CategoryCards() {
  return (
    <section aria-labelledby="categories-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h2 id="categories-heading" className="text-2xl font-semibold tracking-tight">
        What can you report?
      </h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CATEGORIES.map((category) => (
          <li key={category.id}>
            {/* Opens the report form with this category already chosen. */}
            <Link to={`/report?category=${category.id}`} className="card group block h-full p-5 hover:border-signal">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-signal-dark">
                <CategoryIcon category={category.id} className="h-6 w-6" />
              </span>
              <span className="mt-3 block font-semibold decoration-signal decoration-2 underline-offset-4 group-hover:underline">
                {category.label}
              </span>
              <span className="mt-1 block text-sm text-muted">{category.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NeighboursCare({ issues, onUpvoted }) {
  // Unfixed reports with the most "me too" votes.
  const top = issues
    .filter((issue) => issue.status === 'open' || issue.status === 'in_progress')
    .sort((a, b) => b.upvotes - a.upvotes)
    .slice(0, 3);

  return (
    <section aria-labelledby="neighbours-heading" className="border-y border-rule bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="neighbours-heading" className="text-2xl font-semibold tracking-tight">
              Your neighbours care about these
            </h2>
            <p className="mt-1 text-muted">Unfixed reports with the most &ldquo;me too&rdquo; votes. Add yours to push them up the list.</p>
          </div>
          <Link to="/issues?sort=upvotes" className="link">
            See all reports
          </Link>
        </div>
        {top.length === 0 ? (
          <p className="mt-6 text-muted">Nothing is waiting to be fixed right now.</p>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {top.map((issue) => (
              <li key={issue.id} className="card flex flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <CategoryIcon category={issue.category} className="h-4 w-4 shrink-0" />
                    {categoryLabel(issue.category)} · {districtLabel(issue.district)}
                  </span>
                  <StatusBadge status={issue.status} />
                </div>
                <h3 className="mt-3 text-lg font-semibold leading-snug tracking-tight">
                  <Link to={`/issues/${issue.id}`} className="decoration-signal decoration-2 underline-offset-4 hover:underline">
                    {issue.title}
                  </Link>
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{issue.description}</p>
                <div className="mt-auto pt-5">
                  <UpvoteButton
                    issueId={issue.id}
                    issueTitle={issue.title}
                    upvotes={issue.upvotes}
                    onUpvoted={(upvotes) => onUpvoted(issue.id, upvotes)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section aria-labelledby="how-heading">
      <h2 id="how-heading" className="text-2xl font-semibold tracking-tight">
        How it works
      </h2>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 font-semibold text-signal-dark"
            >
              {index + 1}
            </span>
            <h3 className="mt-3 font-semibold">{step.title}</h3>
            <p className="mt-1 text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Dark band with three live numbers. `dark-panel` turns it black-on-white in high contrast (index.css).
function NumbersBand({ stats }) {
  const numbers = [
    { value: stats.total, label: 'problems reported by residents' },
    { value: stats.byStatus.in_progress ?? 0, label: 'being fixed right now' },
    { value: formatPercent(stats.resolutionRate), label: 'already fixed' },
  ];
  return (
    <section aria-labelledby="numbers-heading" className="dark-panel mt-10 rounded-xl bg-gray-900 p-8 text-white">
      <h2 id="numbers-heading" className="sr-only">
        Sarajevo in numbers
      </h2>
      <dl className="grid gap-6 sm:grid-cols-3">
        {numbers.map((item) => (
          <div key={item.label} className="flex flex-col-reverse">
            <dt className="mt-1 text-gray-300">{item.label}</dt>
            <dd className="text-4xl font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function HomePage() {
  useDocumentTitle('Report and track city problems');
  const { data: issues, setData: setIssues, error, reload } = useFetch(() => getIssues(), []);
  const { data: stats } = useFetch(getStats, []);

  // Keep the "me too" count on the card in step with the button.
  function handleUpvoted(id, upvotes) {
    setIssues((list) => list.map((issue) => (issue.id === id ? { ...issue, upvotes } : issue)));
  }

  return (
    <>
      <Hero issues={issues} issuesError={error} stats={stats} />
      {error && (
        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <ErrorMessage error={error} onRetry={reload} />
        </div>
      )}
      <CategoryCards />
      {issues && <NeighboursCare issues={issues} onUpvoted={handleUpvoted} />}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <HowItWorks />
        {stats && <NumbersBand stats={stats} />}
      </div>
    </>
  );
}
