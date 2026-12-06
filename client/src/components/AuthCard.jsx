import { getStats } from '../api.js';
import { formatPercent } from '../format.js';
import useFetch from '../hooks/useFetch.js';

// Dark side panel with live city numbers (no quotes or stories: only real data).
// `dark-panel` turns it black-on-white in high-contrast mode (index.css).
function CityNumbersPanel() {
  const { data: stats } = useFetch(getStats, []);

  return (
    <div className="dark-panel hidden flex-col justify-end bg-gray-900 bg-[radial-gradient(circle_at_30%_20%,rgba(196,22,28,0.45),transparent_55%)] p-10 text-white lg:flex">
      <h2 className="text-2xl font-semibold leading-snug tracking-tight">Sarajevo right now</h2>
      <p className="mt-2 text-gray-300">Live numbers from every report residents have sent.</p>
      {stats && (
        <dl className="mt-8 grid grid-cols-3 gap-4">
          {[
            { value: stats.total, label: 'problems reported' },
            { value: stats.byStatus.in_progress ?? 0, label: 'being fixed now' },
            { value: formatPercent(stats.resolutionRate), label: 'already fixed' },
          ].map((item) => (
            <div key={item.label} className="flex flex-col-reverse rounded-xl bg-white/10 p-4">
              <dt className="text-sm text-gray-300">{item.label}</dt>
              <dd className="text-3xl font-semibold tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

// The sign-in and register pages: the form on the left, city numbers on the right (wide screens only).
export default function AuthCard({ children }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="card grid overflow-hidden lg:grid-cols-2">
        <div className="p-5 sm:p-10">
          <div className="max-w-md">{children}</div>
        </div>
        <CityNumbersPanel />
      </div>
    </div>
  );
}
