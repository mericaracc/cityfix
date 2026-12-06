// One labelled horizontal bar built from plain divs.
// The numbers are written out as text; the bar itself is only a visual aid.
export default function StatBar({ label, icon, count, total, barClass }) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <li>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-medium">
          {icon}
          {label}
        </span>
        <span className="tabular-nums">
          {count} <span className="text-muted">({percent}%)</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}
