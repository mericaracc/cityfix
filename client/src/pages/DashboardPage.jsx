import { CATEGORIES, STATUSES, districtLabel } from '../constants.js';
import { getStats } from '../api.js';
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
    <div className="border-t-2 border-ink pt-3">
      <dt className="font-bold">{label}</dt>
      <dd className="mt-2 text-7xl font-black leading-none tracking-tighter tabular-nums">{value}</dd>
      {detail && <dd className="mt-2 text-sm text-muted">{detail}</dd>}
    </div>
  );
}

function BarPanel({ id, title, children }) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} className="mb-5">
        {title}
      </SectionHeading>
      <ul className="space-y-4">{children}</ul>
    </section>
  );
}

function Stats({ stats }) {
  const resolved = stats.byStatus.resolved ?? 0;
  const inProgress = stats.byStatus.in_progress ?? 0;

  return (
    <>
      <dl className="grid gap-8 sm:grid-cols-3 sm:gap-6">
        <KeyNumber label="Problems reported" value={stats.total} />
        <KeyNumber label="Resolution rate" value={formatPercent(stats.resolutionRate)} detail={`${resolved} of ${stats.total} resolved`} />
        <KeyNumber label="Being fixed now" value={inProgress} detail="Status: in progress" />
      </dl>

      <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-6">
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
        <BarPanel id="category-heading" title="By category">
          {CATEGORIES.map((category) => (
            <StatBar
              key={category.id}
              label={category.label}
              icon={<CategoryIcon category={category.id} className="h-5 w-5" />}
              count={stats.byCategory[category.id] ?? 0}
              total={stats.total}
              barClass="bg-ink"
            />
          ))}
        </BarPanel>
      </div>

      <section aria-labelledby="districts-heading" className="mt-14">
        <SectionHeading id="districts-heading" className="mb-2">
          Districts with the most reports
        </SectionHeading>
        {stats.topDistricts.length === 0 ? (
          <p className="text-muted">No districts yet.</p>
        ) : (
          <ol className="divide-y divide-rule">
            {stats.topDistricts.map((item, index) => (
              <li key={item.district} className="flex items-center gap-4 py-3">
                <span aria-hidden="true" className="w-8 text-2xl font-black tabular-nums text-signal">{index + 1}</span>
                <span className="flex-1 text-lg font-bold">{districtLabel(item.district)}</span>
                <span className="tabular-nums text-muted">
                  {item.count} {item.count === 1 ? 'report' : 'reports'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { data: stats, error, loading, reload } = useFetch(getStats, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader number="04" title="City dashboard">How many problems Sarajevo residents have reported, and how many the city has fixed.</PageHeader>
      {loading && <LoadingMessage>Loading statistics…</LoadingMessage>}
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {stats && !loading && stats.total === 0 && (
        <EmptyState title="No reports yet">Statistics appear once the first problem is reported.</EmptyState>
      )}
      {stats && !loading && stats.total > 0 && <Stats stats={stats} />}
    </div>
  );
}
