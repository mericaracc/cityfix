// One KPI card: a label, a big number and an optional detail line. Use inside a <dl>.
export default function KeyNumber({ label, value, detail }) {
  return (
    <div className="card p-5">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="mt-2 text-3xl font-semibold tabular-nums">{value}</dd>
      {detail && <dd className="mt-2 text-sm text-muted">{detail}</dd>}
    </div>
  );
}
