import { Link } from 'react-router-dom';
import { getIssues, getStats } from '../api.js';
import { CATEGORIES } from '../constants.js';
import { formatPercent } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { CategoryIcon } from '../components/Icons.jsx';
import IssuesMap from '../components/IssuesMap.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';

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

function CityNumbers() {
  const { data: stats, error, loading } = useFetch(getStats, []);

  if (loading) return <p role="status" className="text-teal-100">Loading city numbers…</p>;
  if (error) return <p className="text-teal-100">City numbers are unavailable right now.</p>;

  const numbers = [
    { value: stats.total, label: 'problems reported' },
    { value: stats.byStatus.in_progress ?? 0, label: 'being fixed now' },
    { value: formatPercent(stats.resolutionRate), label: 'already resolved' },
  ];

  return (
    <dl className="grid grid-cols-3 divide-x divide-teal-700/60">
      {numbers.map((item) => (
        <div key={item.label} className="flex flex-col-reverse px-3 first:pl-0">
          <dt className="text-sm text-teal-100">{item.label}</dt>
          <dd className="text-3xl font-extrabold tabular-nums text-white sm:text-4xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Every report on one map, so visitors see the city at a glance.
function ReportsMap() {
  const { data: issues, error, loading, reload } = useFetch(() => getIssues(), []);

  if (loading) return <LoadingMessage>Loading the map of reports…</LoadingMessage>;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  return <IssuesMap issues={issues} label="Map of Sarajevo showing all reports" />;
}

export default function HomePage() {
  useDocumentTitle('Report and track city problems');

  return (
    <>
      <section className="bg-harbor text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              See something broken in Sarajevo? Tell the city, then watch it get fixed.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-teal-50">
              Potholes, overflowing bins, dark streets and blocked ramps make Sarajevo harder to live in, from Baščaršija
              to Ilidža, most of all for older people, parents with prams and wheelchair users. CityFix Sarajevo puts every
              report on a public list and map until it is solved.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/report" className="btn bg-amber-300 text-ink hover:bg-amber-200">
                Report a problem
              </Link>
              <Link to="/issues" className="btn border border-teal-200/60 text-white hover:bg-teal-800">
                Browse reports
              </Link>
            </div>
          </div>

          <section aria-labelledby="numbers-heading" className="rounded-2xl border border-teal-700/70 bg-teal-900/40 p-5 sm:p-6">
            <h2 id="numbers-heading" className="mb-4 font-semibold text-teal-50">
              Sarajevo so far
            </h2>
            <CityNumbers />
          </section>
        </div>
      </section>

      <section aria-labelledby="map-heading" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="map-heading" className="text-2xl font-extrabold tracking-tight text-harbor sm:text-3xl">
            Reports across Sarajevo
          </h2>
          <Link to="/issues" className="font-semibold text-teal-800 underline underline-offset-4">
            Browse all reports
          </Link>
        </div>
        <ReportsMap />
      </section>

      <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 id="how-heading" className="text-2xl font-extrabold tracking-tight text-harbor sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t-4 border-teal-700 pt-4">
              <p className="text-sm font-bold text-teal-800" aria-hidden="true">
                Step {index + 1}
              </p>
              <h3 className="mt-1 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-slate-700">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="what-heading" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="what-heading" className="text-2xl font-extrabold tracking-tight text-harbor sm:text-3xl">
            What you can report
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {CATEGORIES.map((category) => (
              <li key={category.id}>
                <Link
                  to={`/issues?category=${category.id}`}
                  className="flex h-full flex-col gap-2 rounded-xl border border-slate-200 p-4 hover:border-teal-600 hover:bg-teal-50"
                >
                  <CategoryIcon category={category.id} className="h-7 w-7 text-teal-700" />
                  <span className="font-bold">{category.label}</span>
                  <span className="text-sm text-slate-600">{category.hint}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
