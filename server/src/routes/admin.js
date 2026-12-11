import { Router } from 'express';
import { requireAdmin, requireUser } from '../auth.js';
import { readJson } from '../store.js';

export function adminRoutes(dbFile, sessions) {
  const router = Router();

  router.get('/summary', sessions.loadUser, requireUser, requireAdmin, async (req, res, next) => {
    try {
      const { reports, users } = await readJson(dbFile);
      const byStatus = { open: 0, in_progress: 0, fixed: 0 };
      const byCategory = { roads: 0, garbage: 0, streetlights: 0, accessibility: 0 };
      for (const report of reports) {
        byStatus[report.status] += 1;
        byCategory[report.category] += 1;
      }
      res.json({
        counts: { byStatus, byCategory },
        users: {
          residents: users.filter(user => user.role === 'resident').length,
          admins: users.filter(user => user.role === 'admin').length,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
