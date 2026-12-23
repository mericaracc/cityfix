import { db } from '../database/database.ts';
import type { ApiRequest, Report, Sessions } from '../types.ts';
import { Router } from 'express';
import { neighborhoods } from '../reports/neighborhoods.ts';
import { publicReport } from '../reports/publicReport.ts';
import { avgDaysToFix, dayMs, statusCounts } from '../reports/reportStats.ts';
import { reportDetails } from '../database/store.ts';
import { categories } from '../validation/validation.ts';

export function statusRoutes(sessions: Sessions) {
  const router = Router();

  router.get('/', sessions.loadUser, (req: ApiRequest, res) => {
    const reports = db.prepare('SELECT * FROM reports').all() as Report[];
    const now = Date.now();
    const fixedLast30Days = reports.filter(report => {
      const fixedAt = report.fixedAt ? Date.parse(report.fixedAt) : 0;
      return report.status === 'fixed' && fixedAt >= now - 30 * dayMs && fixedAt <= now;
    }).length;

    // Keep the city list order. Only neighborhoods with reports are listed:
    // the search list has 35 places, and rows of zeros would hide the real ones.
    const byNeighborhood = neighborhoods
      .map(({ name }) => ({ name, local: reports.filter(report => report.neighborhood === name) }))
      .filter(({ local }) => local.length > 0)
      .map(({ name, local }) => ({ name, ...statusCounts(local), avgDaysToFix: avgDaysToFix(local) }));
    const byCategory = categories.map(category => {
      const group = reports.filter(report => report.category === category);
      return { category, ...statusCounts(group) };
    });

    // The five unfixed reports with the most support; newest first when tied.
    const top = reports
      .filter(report => report.status !== 'fixed')
      .map(report => reportDetails(report, req.user?.id));
    top.sort((a, b) => b.supporters - a.supporters || b.createdAt.localeCompare(a.createdAt));
    const topOpen = top.slice(0, 5).map(report => publicReport(report, req.user, req.language));

    res.json({
      totals: { reports: reports.length, ...statusCounts(reports) },
      fixedLast30Days, avgDaysToFix: avgDaysToFix(reports),
      byNeighborhood, byCategory, topOpen,
    });
  });

  return router;
}
