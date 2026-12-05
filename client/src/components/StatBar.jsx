// One labelled horizontal bar built from plain divs.
// The numbers are written out as text; the bar itself is only a visual aid.
export default function StatBar({ label, icon, count, total, barClass }) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <li>
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-medium">
          {icon}
          {label}
        </span>
        <span className="tabular-nums text-slate-700">
          {count} <span className="text-slate-600">({percent}%)</span>
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}
