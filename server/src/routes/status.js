import { Router } from 'express';
import { neighborhoods } from '../neighborhoods.js';
import { publicReport } from '../publicReport.js';
import { avgDaysToFix, dayMs, statusCounts } from '../reportStats.js';
import { readJson } from '../store.js';
import { categories } from '../validation.js';

export function statusRoutes(dbFile, sessions) {
  const router = Router();

  router.get('/', sessions.loadUser, async (req, res, next) => {
    try {
      const { reports } = await readJson(dbFile);
      const now = Date.now();
      const fixedLast30Days = reports.filter(report => {
        const fixedAt = Date.parse(report.fixedAt);
        return report.status === 'fixed' && fixedAt >= now - 30 * dayMs && fixedAt <= now;
      }).length;

      // Start with the city lists so even empty groups appear in the same order.
      const byNeighborhood = neighborhoods.map(({ name }) => {
        const local = reports.filter(report => report.neighborhood === name);
        return { name, ...statusCounts(local), avgDaysToFix: avgDaysToFix(local) };
      });
      const byCategory = categories.map(category => {
        const group = reports.filter(report => report.category === category);
        return { category, ...statusCounts(group) };
      });
      const topOpen = reports
        .filter(report => report.status === 'open' || report.status === 'in_progress')
        .sort((a, b) => b.supporterIds.length - a.supporterIds.length)
        .slice(0, 5)
        .map(report => publicReport(report, req.user, req.language));

      res.json({
        totals: { reports: reports.length, ...statusCounts(reports) },
        fixedLast30Days, avgDaysToFix: avgDaysToFix(reports),
        byNeighborhood, byCategory, topOpen,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
