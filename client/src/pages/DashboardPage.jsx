import { CATEGORIES, STATUSES, districtLabel } from '../constants.js';
import { EXPORT_URLS, getStats } from '../api.js';
import { formatPercent } from '../format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import StatBar from '../components/StatBar.jsx';
import { CategoryIcon, StatusIcon } from '../components/Icons.jsx';

function KeyNumber({ label, value, detail }) {
  return (
    <div className="card p-5">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="mt-2 text-3xl font-semibold tabular-nums">{value}</dd>
      {detail && <dd className="mt-2 text-sm text-muted">{detail}</dd>}
    </div>
  );
}

function BarPanel({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="card p-5">
      <SectionHeading id={id} className="mb-5">
        {title}
      </SectionHeading>
      <ul className="space-y-4">{children}</ul>
    </section>
  );
}

// Fill classes for the category share bar, in CATEGORIES order: grays plus shades of
// the one red accent. The colours only separate the segments; the list below the bar
// names each one in words with its %.
const SEGMENT_CLASSES = ['bg-ink', 'bg-signal', 'bg-gray-500', 'bg-red-300', 'bg-gray-300'];

/** "+3 vs previous week", "−1 vs previous week" or "Same as previous week". */
function weekDelta(thisWeek, previousWeek) {
  const difference = thisWeek - previousWeek;
  if (difference === 0) return 'Same as previous week';
  return `${difference > 0 ? '+' : '−'}${Math.abs(difference)} vs previous week (${previousWeek})`;
}

function CategoryShare({ stats }) {
  const shares = CATEGORIES.map((category, index) => ({
    ...category,
    count: stats.byCategory[category.id] ?? 0,
    percent: Math.round(((stats.byCategory[category.id] ?? 0) / stats.total) * 100),
    segmentClass: SEGMENT_CLASSES[index],
  }));

  return (
    <section aria-labelledby="category-heading" className="card p-5">
      <SectionHeading id="category-heading" className="mb-5">
        Share by category
      </SectionHeading>
      {/* One bar split into segments; hidden from screen readers because the list says the same in words. */}
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {shares
          .filter((share) => share.count > 0)
          .map((share) => (
            // flex-grow by count: the segments always fill the bar exactly, even when rounded % add up to 99.
            <div key={share.id} className={share.segmentClass} style={{ flexGrow: share.count }} />
          ))}
      </div>
      <ul className="mt-4 divide-y divide-rule">
        {shares.map((share) => (
          <li key={share.id} className="flex items-center gap-3 py-2">
            <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${share.segmentClass}`} />
            <CategoryIcon category={share.id} className="h-5 w-5 shrink-0 text-muted" />
            <span className="flex-1 font-medium">{share.label}</span>
            <span className="tabular-nums">
              {share.count} <span className="text-muted">({share.percent}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RepairSpeed({ stats }) {
  const percent = Math.round(stats.resolvedWithin7DaysRate * 100);
  const median = stats.medianDaysToResolve;

  return (
    <section aria-labelledby="speed-heading" className="card mt-10 p-5">
      <SectionHeading id="speed-heading" className="mb-5">
        How fast problems get fixed
      </SectionHeading>
      <div className="grid gap-8 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-8">
          <p id="within-week-label" className="flex flex-wrap items-baseline justify-between gap-x-4 font-medium">
            Resolved within 7 days of being reported
            <span className="text-3xl font-semibold tabular-nums">{percent}%</span>
          </p>
          {/* role="meter": screen readers announce "Resolved within 7 days…, 33%". */}
          <div
            role="meter"
            aria-labelledby="within-week-label"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${percent}%`}
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100"
          >
            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">Counted over all {stats.byStatus.resolved ?? 0} resolved reports.</p>
        </div>
        <dl className="md:col-span-4">
          <dt className="font-medium">Median time to fix</dt>
          <dd className="mt-1 text-3xl font-semibold tabular-nums">
            {median === null ? 'No fixes yet' : `${median} ${median === 1 ? 'day' : 'days'}`}
          </dd>
          <dd className="mt-2 text-sm text-muted">Half of the fixed problems took less time, half took more.</dd>
        </dl>
      </div>
    </section>
  );
}

function OpenData() {
  return (
    <section aria-labelledby="open-data-heading" className="card mt-10 p-5 sm:p-6">
      <SectionHeading id="open-data-heading">Open data</SectionHeading>
      <p className="mt-2 max-w-2xl text-muted">
        Every report is public. Download the full list to check our numbers or build something with it: title, category,
        district, status, support, dates and map position.
      </p>
      <ul className="mt-4 flex flex-wrap gap-3">
        <li>
          <a href={EXPORT_URLS.csv} download className="btn-secondary">
            Download all reports (CSV, spreadsheet)
          </a>
        </li>
        <li>
          <a href={EXPORT_URLS.json} download="cityfix-sarajevo.json" className="btn-secondary">
            Download all reports (JSON)
          </a>
        </li>
      </ul>
      <p className="mt-4 text-sm text-muted">
        Privacy: reporter names and comments are never included in the download.
      </p>
    </section>
  );
}

function Stats({ stats }) {
  const resolved = stats.byStatus.resolved ?? 0;
  const inProgress = stats.byStatus.in_progress ?? 0;

  return (
    <>
      {/* KPI strip: four white cards. */}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KeyNumber label="Problems reported" value={stats.total} />
        <KeyNumber label="New this week" value={stats.newThisWeek} detail={weekDelta(stats.newThisWeek, stats.newPreviousWeek)} />
        <KeyNumber label="Resolution rate" value={formatPercent(stats.resolutionRate)} detail={`${resolved} of ${stats.total} resolved`} />
        <KeyNumber label="Being fixed now" value={inProgress} detail="Status: in progress" />
      </dl>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <BarPanel id="status-heading" title="By status">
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
        <CategoryShare stats={stats} />
      </div>

      <RepairSpeed stats={stats} />

      <section aria-labelledby="districts-heading" className="card mt-10 p-5">
        <SectionHeading id="districts-heading" className="mb-2">
          Districts with the most reports
        </SectionHeading>
        {stats.topDistricts.length === 0 ? (
          <p className="text-muted">No districts yet.</p>
        ) : (
          <ol className="divide-y divide-rule">
            {stats.topDistricts.map((item, index) => (
              <li key={item.district} className="flex items-center gap-3 py-3 last:pb-0">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold tabular-nums text-gray-700"
                >
                  {index + 1}
                </span>
                <span className="flex-1 font-medium">{districtLabel(item.district)}</span>
                <span className="tabular-nums text-muted">
                  {item.count} {item.count === 1 ? 'report' : 'reports'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <OpenData />
    </>
  );
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { data: stats, error, loading, reload } = useFetch(getStats, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="City dashboard">How many problems Sarajevo residents have reported, and how many the city has fixed.</PageHeader>
      {loading && <LoadingMessage>Loading statistics…</LoadingMessage>}
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {stats && !loading && stats.total === 0 && (
        <EmptyState title="No reports yet">Statistics appear once the first problem is reported.</EmptyState>
      )}
      {stats && !loading && stats.total > 0 && <Stats stats={stats} />}
    </div>
  );
}
