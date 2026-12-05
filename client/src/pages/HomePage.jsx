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
import StatusBadge from '../components/StatusBadge.jsx';

// The Home page is laid out like a newspaper front page (SPEC v4 "Broadsheet").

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

// Section heading in newspaper style: serif, sitting on a double rule.
function PaperHeading({ id, children }) {
  return (
    <h2 id={id} className="border-t-4 border-double border-ink pt-3 font-serif text-2xl font-bold sm:text-3xl">
      {children}
    </h2>
  );
}

function Masthead() {
  return (
    <div className="border-b-4 border-double border-ink pb-5 pt-6 text-center">
      <p className="micro flex flex-wrap justify-between gap-x-4 gap-y-1 border-y border-ink py-1.5">
        <span>{formatToday()}</span>
        <span>Sarajevo edition</span>
        <span>Demo data</span>
      </p>
      <h1 className="mt-5 font-serif text-5xl font-bold leading-none tracking-tight sm:text-7xl lg:text-8xl">
        CityFix Sarajevo
      </h1>
      <p className="mx-auto mt-4 max-w-2xl font-serif text-lg italic">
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
    <section aria-labelledby="supported-heading">
      <Kicker>Ranked by residents</Kicker>
      <h2 id="supported-heading" className="mt-1 font-serif text-2xl font-bold leading-snug">
        Most supported open reports
      </h2>
      {issues.length === 0 ? (
        <p className="mt-3 font-serif italic">No open reports right now.</p>
      ) : (
        <ol className="mt-3 divide-y divide-rule border-y border-ink">
          {issues.map((issue, index) => (
            <li key={issue.id} className="flex gap-3 py-3">
              <span aria-hidden="true" className="w-7 shrink-0 font-serif text-2xl font-bold leading-none text-signal">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-bold leading-snug">
                  <Link to={`/issues/${issue.id}`} className="decoration-signal decoration-2 underline-offset-4 hover:underline">
                    {issue.title}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-muted">
                  {districtLabel(issue.district)} · <span className="font-bold text-ink">{issue.upvotes}</span>{' '}
                  {issue.upvotes === 1 ? 'resident' : 'residents'} said me too
                </p>
              </div>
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
      <PaperHeading id="latest-heading">Latest reports</PaperHeading>
      <ul className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {issues.map((issue) => (
          <li key={issue.id} className="border-t border-ink pt-3">
            <Kicker>{categoryLabel(issue.category)}</Kicker>
            <h3 className="mt-1 font-serif text-xl font-bold leading-snug">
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
            <div className="mt-2">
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
  if (loading) content = <p role="status">Loading city numbers…</p>;
  else if (error) content = <p>City numbers are unavailable right now.</p>;
  else {
    const numbers = [
      { value: stats.total, label: 'problems reported' },
      { value: stats.byStatus.in_progress ?? 0, label: 'being fixed now' },
      { value: formatPercent(stats.resolutionRate), label: 'already resolved' },
    ];
    content = (
      <dl className="divide-y divide-rule">
        {numbers.map((item) => (
          <div key={item.label} className="flex flex-col-reverse py-3">
            <dt className="text-sm">{item.label}</dt>
            <dd className="font-serif text-5xl font-bold leading-none tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <section aria-labelledby="numbers-heading" className="border-2 border-ink bg-white p-5">
      <h2 id="numbers-heading" className="micro border-b border-ink pb-2">
        Sarajevo by the numbers
      </h2>
      {content}
    </section>
  );
}

function CallToReport() {
  return (
    <section aria-labelledby="call-heading">
      <h2 id="call-heading" className="font-serif text-2xl font-bold leading-snug">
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div>
          <Kicker>Live map</Kicker>
          <h2 id="map-heading" className="mt-1 font-serif text-4xl font-bold leading-tight sm:text-5xl">
            Reports across Sarajevo
          </h2>
        </div>
        <Link to="/issues" className="link">
          Browse all reports
        </Link>
      </div>
      <figure className="mt-4">
        <IssuesMap issues={issues} label="Map of Sarajevo showing all reports" />
        <figcaption className="mt-3 border-t border-ink pt-1 font-serif text-sm italic">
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
          <div className="mt-12">
            <LatestReports issues={issues.slice(0, 4)} />
          </div>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <Masthead />

      {/* Front page grid: map and stories in eight columns, a sidebar in four, split by a vertical rule. */}
      <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="min-w-0 lg:col-span-8">
          {stories}
        </div>
        <aside aria-label="Take part" className="space-y-10 lg:col-span-4 lg:border-l lg:border-ink lg:pl-6">
          {issues && <MostSupportedList issues={mostSupportedOpen(issues)} />}
          <CallToReport />
          <NumbersBox />
        </aside>
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-12 lg:gap-x-6">
        <section aria-labelledby="how-heading" className="lg:col-span-7">
          <PaperHeading id="how-heading">How it works</PaperHeading>
          <ol className="mt-5 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <p aria-hidden="true" className="font-serif text-5xl font-bold leading-none text-signal">
                  {index + 1}
                </p>
                <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
                <p className="mt-1 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="what-heading" className="lg:col-span-5">
          <PaperHeading id="what-heading">What you can report</PaperHeading>
          <ul className="mt-2 divide-y divide-rule">
            {CATEGORIES.map((category) => (
              <li key={category.id}>
                <Link to={`/issues?category=${category.id}`} className="group flex items-start gap-3 py-3">
                  <CategoryIcon category={category.id} className="mt-0.5 h-6 w-6 shrink-0" />
                  <span>
                    <span className="block font-bold decoration-signal decoration-2 underline-offset-4 group-hover:underline">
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
