import { Router } from 'express';
import { readJson } from '../store.js';
import { categories } from '../validation.js';

const dayMs = 24 * 60 * 60 * 1000;

function reportStats(reports) {
  const fixed = reports.filter(report => report.status === 'fixed');
  const timed = fixed.filter(report => report.fixedAt);
  let totalDays = 0;
  for (const report of timed) {
    totalDays += (Date.parse(report.fixedAt) - Date.parse(report.createdAt)) / dayMs;
  }

  return {
    total: reports.length,
    fixed: fixed.length,
    open: reports.filter(report => report.status === 'open').length,
    inProgress: reports.filter(report => report.status === 'in_progress').length,
    avgDaysToFix: timed.length ? Number((totalDays / timed.length).toFixed(1)) : 0,
  };
}

export function reportRoutes(dbFile) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    const { category } = req.query;
    if (category !== undefined && !categories.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    try {
      const data = await readJson(dbFile);
      const reports = data.reports.filter(report => !category || report.category === category);
      reports.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const stats = reportStats(reports);
      // The public report shape omits the timestamp used for repair statistics.
      for (const report of reports) delete report.fixedAt;
      res.json({ reports, stats });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
