import { prisma } from '../db.ts';
import type { ApiRequest, Sessions } from '../types.ts';
import { Router } from 'express';
import { neighborhoods } from '../neighborhoods.ts';
import { publicReport } from '../publicReport.ts';
import { avgDaysToFix, dayMs, statusCounts } from '../reportStats.ts';
import { reportDetails } from '../store.ts';
import { categories } from '../validation.ts';

export function statusRoutes(sessions: Sessions) {
  const router = Router();

  router.get('/', sessions.loadUser, async (req: ApiRequest, res, next) => {
    try {
      const reports = await prisma.report.findMany({
        select: { status: true, neighborhood: true, category: true, createdAt: true, fixedAt: true },
      });
      const now = Date.now();
      const fixedLast30Days = reports.filter(report => {
        const fixedAt = report.fixedAt?.getTime() ?? 0;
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
      const top = await prisma.report.findMany({
        where: { status: { in: ['open', 'in_progress'] } },
        include: reportDetails(req.user?.id),
        orderBy: [{ supports: { _count: 'desc' } }, { createdAt: 'desc' }],
        take: 5,
      });
      const topOpen = top.map(report => publicReport(report, req.user, req.language));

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
