export default function StatsStrip({ stats }) {
  const { total, fixed, avgDaysToFix } = stats
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium sm:gap-x-3">
      <span>{total.toLocaleString('en')} {total === 1 ? 'report' : 'reports'}</span>
      <span aria-hidden="true" className="text-sm text-muted">•</span>
      <span>{fixed.toLocaleString('en')} fixed</span>
      {avgDaysToFix != null && (
        <>
          <span aria-hidden="true" className="text-sm text-muted">•</span>
          <span>avg {avgDaysToFix} {avgDaysToFix === 1 ? 'day' : 'days'}</span>
        </>
      )}
    </p>
  )
}
