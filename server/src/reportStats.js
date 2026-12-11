export const dayMs = 24 * 60 * 60 * 1000;

export function statusCounts(reports) {
  return {
    open: reports.filter(report => report.status === 'open').length,
    inProgress: reports.filter(report => report.status === 'in_progress').length,
    fixed: reports.filter(report => report.status === 'fixed').length,
  };
}

export function avgDaysToFix(reports) {
  const timed = reports.filter(report => report.status === 'fixed' && report.fixedAt);
  if (!timed.length) return null;
  let totalDays = 0;
  for (const report of timed) {
    totalDays += (Date.parse(report.fixedAt) - Date.parse(report.createdAt)) / dayMs;
  }
  return Number((totalDays / timed.length).toFixed(1));
}
