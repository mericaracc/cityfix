// One labelled horizontal bar built from plain divs.
// The numbers are written out as text; the bar itself is only a visual aid.
export default function StatBar({ label, icon, count, total, barClass }) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <li>
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-semibold">
          {icon}
          {label}
        </span>
        <span className="tabular-nums">
          {count} <span className="text-muted">({percent}%)</span>
        </span>
      </div>
      <div className="h-3 border-b border-ink" aria-hidden="true">
        <div className={`h-full ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}
