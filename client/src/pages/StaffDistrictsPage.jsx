import { getDistrictStatus } from '../api.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import DistrictStatusList, { citySummary } from '../components/DistrictStatusList.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingMessage from '../components/LoadingMessage.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Staff portal: the same district table residents see on /status.
export default function StaffDistrictsPage() {
  useDocumentTitle('Districts');
  const { data: rows, error, loading, reload } = useFetch(getDistrictStatus, []);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Districts">
        A district needs attention when a report has waited two weeks or more without being fixed.
      </PageHeader>
      {loading && <LoadingMessage>Loading district status…</LoadingMessage>}
      {error && <ErrorMessage error={error} onRetry={reload} />}
      {rows && !loading && (
        <section aria-labelledby="districts-heading">
          <h2 id="districts-heading" className="mb-4 text-2xl font-semibold tracking-tight">
            {citySummary(rows)}
          </h2>
          <DistrictStatusList rows={rows} />
        </section>
      )}
    </div>
  );
}
