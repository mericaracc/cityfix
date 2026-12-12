import type { Report } from './generated/prisma/client.ts';

type TimedReport = Pick<Report, 'status' | 'createdAt' | 'fixedAt'>;
export const dayMs = 24 * 60 * 60 * 1000;

export function statusCounts(reports: TimedReport[]) {
  return {
    open: reports.filter(report => report.status === 'open').length,
    inProgress: reports.filter(report => report.status === 'in_progress').length,
    fixed: reports.filter(report => report.status === 'fixed').length,
  };
}

export function avgDaysToFix(reports: TimedReport[]) {
  let totalDays = 0;
  let count = 0;
  for (const report of reports) {
    if (report.status !== 'fixed' || !report.fixedAt) continue;
    totalDays += (report.fixedAt.getTime() - report.createdAt.getTime()) / dayMs;
    count++;
  }
  return count ? Number((totalDays / count).toFixed(1)) : null;
}
