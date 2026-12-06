import { Link } from 'react-router-dom';
import { getIssues, getStats } from '../api.js';
import { CATEGORIES, categoryLabel, districtLabel } from '../constants.js';
import { formatDate, formatPercent, formatToday, timeAgo } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { CategoryIcon } from '../components/Icons.jsx';
import IssuesMap from '../components/IssuesMap.jsx';
import Kicker from '../components/Kicker.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

// Home page: intro, the map with the latest reports, and a sidebar of cards (SPEC v6 clean look).

const STEPS = [
  {
    title: 'Report it',
    text: 'Describe the problem, choose the district, add the address and, if you like, a map pin and a photo. No account needed.',
  },
  {
    title: 'Keep your code',
    text: 'You get a tracking code like CF-7K2Q9M. Neighbours can say "me too" to raise its priority.',
  },
  {
    title: 'Watch it get fixed',
    text: 'City staff update the status from open to in progress to resolved, with a note at every step.',
  },
];

// Page intro: date line, the one <h1> and a short summary.
function Intro() {
  return (
    <div className="pt-10">
      <p className="flex flex-wrap gap-x-2 gap-y-1 text-sm font-medium text-muted">
        <span>{formatToday()}</span>
        <span aria-hidden="true">·</span>
        <span>Sarajevo edition</span>
        <span aria-hidden="true">·</span>
        <span>Demo data</span>
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">CityFix Sarajevo</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Broken roads, overflowing bins, dark streets and blocked ramps, reported by residents and kept on the record until
        they are fixed.
      </p>
    </div>
  );
}

// Open reports, most "me too" votes first; ties keep the newest first (the API order).
function mostSupportedOpen(issues) {
  return issues.filter((issue) => issue.status === 'open').sort((a, b) => b.upvotes - a.upvotes);
}

function MostSupportedList({ issues }) {
  return (
    <section aria-labelledby="supported-heading" className="card p-5">
      <Kicker>Ranked by residents</Kicker>
      <h2 id="supported-heading" className="mt-1 text-lg font-semibold tracking-tight">
        Most supported open reports
      </h2>
      {issues.length === 0 ? (
        <p className="mt-3 text-muted">No open reports right now.</p>
      ) : (
        <ol className="mt-3 divide-y divide-rule">
          {issues.map((issue, index) => (
            <li key={issue.id} className="flex items-start gap-3 py-3 last:pb-0">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold tabular-nums text-gray-700"
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-medium leading-snug">
                  <Link to={`/issues/${issue.id}`} className="decoration-signal decoration-2 underline-offset-4 hover:underline">
                    {issue.title}
                  </Link>
                </h3>
                <p className="mt-0.5 text-sm text-muted">{districtLabel(issue.district)}</p>
              </div>
              {/* Support count on the right; the words keep it clear for screen readers. */}
              <p className="w-24 shrink-0 text-right text-xs text-muted">
                <span className="block text-base font-semibold tabular-nums text-ink">{issue.upvotes}</span>
                {issue.upvotes === 1 ? 'resident' : 'residents'} said me too
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function LatestReports({ issues }) {
  return (
    <section aria-labelledby="latest-heading">
      <SectionHeading id="latest-heading">Latest reports</SectionHeading>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {issues.map((issue) => (
          <li key={issue.id} className="card flex flex-col p-5">
            <Kicker>{categoryLabel(issue.category)}</Kicker>
            <h3 className="mt-1 font-semibold leading-snug">
              <Link to={`/issues/${issue.id}`} className="decoration-signal decoration-2 underline-offset-4 hover:underline">
                {issue.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm text-muted">
              {districtLabel(issue.district)},{' '}
              <time dateTime={issue.createdAt} title={formatDate(issue.createdAt)}>
                {timeAgo(issue.createdAt)}
              </time>
            </p>
            <div className="mt-auto pt-3">
              <StatusBadge status={issue.status} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NumbersBox() {
  const { data: stats, error, loading } = useFetch(getStats, []);

  let content;
  if (loading) content = <p role="status" className="mt-3 text-muted">Loading city numbers…</p>;
  else if (error) content = <p className="mt-3 text-muted">City numbers are unavailable right now.</p>;
  else {
    const numbers = [
      { value: stats.total, label: 'problems reported' },
      { value: stats.byStatus.in_progress ?? 0, label: 'being fixed now' },
      { value: formatPercent(stats.resolutionRate), label: 'already resolved' },
    ];
    content = (
      <dl className="mt-3 divide-y divide-rule">
        {numbers.map((item) => (
          <div key={item.label} className="flex flex-col-reverse py-3 last:pb-0">
            <dt className="text-sm text-muted">{item.label}</dt>
            <dd className="text-3xl font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <section aria-labelledby="numbers-heading" className="card p-5">
      <h2 id="numbers-heading" className="text-lg font-semibold tracking-tight">
        Sarajevo by the numbers
      </h2>
      {content}
    </section>
  );
}

function CallToReport() {
  return (
    <section aria-labelledby="call-heading" className="card p-5">
      <h2 id="call-heading" className="text-lg font-semibold leading-snug tracking-tight">
        See something broken in Sarajevo? Tell the city, then watch it get fixed.
      </h2>
      <p className="mt-3 leading-relaxed text-muted">
        Potholes, overflowing bins, dark streets and blocked ramps make Sarajevo harder to live in, most of all for older
        people, parents with prams and wheelchair users. Every report stays on a public list and map until it is solved.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to="/report" className="btn-primary">
          Report a problem
        </Link>
        <Link to="/issues" className="btn-secondary">
          Browse reports
        </Link>
      </div>
    </section>
  );
}

function ReportsMap({ issues }) {
  return (
    <section aria-labelledby="map-heading">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <Kicker>Live map</Kicker>
          <h2 id="map-heading" className="mt-1 text-2xl font-semibold tracking-tight">
            Reports across Sarajevo
          </h2>
        </div>
        <Link to="/issues" className="link">
          Browse all reports
        </Link>
      </div>
      {/* The map, its legend and caption sit together in one card. */}
      <figure className="card mt-4 overflow-hidden p-5">
        <IssuesMap issues={issues} label="Map of Sarajevo showing all reports" />
        <figcaption className="mt-3 border-t border-rule pt-3 text-sm text-muted">
          Every report with a pin, from Vogošća in the north to Ilidža in the west.
        </figcaption>
      </figure>
    </section>
  );
}

export default function HomePage() {
  useDocumentTitle('Report and track city problems');
  // One list of reports feeds the map, the latest reports and the ranked sidebar list.
  const { data: issues, error, loading, reload } = useFetch(() => getIssues(), []);

  let stories;
  if (loading) stories = <LoadingMessage>Loading the latest reports…</LoadingMessage>;
  else if (error) stories = <ErrorMessage error={error} onRetry={reload} />;
  else {
    // The API returns the newest reports first.
    stories = (
      <>
        <ReportsMap issues={issues} />
        {issues.length > 0 && (
          <div className="mt-10">
            <LatestReports issues={issues.slice(0, 4)} />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <Intro />

      {/* Two columns on wide screens: map and latest reports (8 of 12) and a sidebar of cards (4 of 12). */}
      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="min-w-0 lg:col-span-8">
          {stories}
        </div>
        <aside aria-label="Take part" className="space-y-6 lg:col-span-4">
          {issues && <MostSupportedList issues={mostSupportedOpen(issues)} />}
          <CallToReport />
          <NumbersBox />
        </aside>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-x-8">
        <section aria-labelledby="how-heading" className="lg:col-span-7">
          <SectionHeading id="how-heading">How it works</SectionHeading>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="card p-5">
                <p
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-signal text-sm font-semibold text-white"
                >
                  {index + 1}
                </p>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-1 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="what-heading" className="lg:col-span-5">
          <SectionHeading id="what-heading">What you can report</SectionHeading>
          <ul className="card mt-4 divide-y divide-rule">
            {CATEGORIES.map((category) => (
              <li key={category.id}>
                <Link to={`/issues?category=${category.id}`} className="group flex items-start gap-3 px-5 py-3">
                  <CategoryIcon category={category.id} className="mt-0.5 h-5 w-5 shrink-0 text-muted" />
                  <span>
                    <span className="block font-medium decoration-signal decoration-2 underline-offset-4 group-hover:underline">
                      {category.label}
                    </span>
                    <span className="block text-sm text-muted">{category.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
