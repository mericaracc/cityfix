import { Router } from 'express';
import { requireAdmin, requireResident, requireUser } from '../auth/session.ts';
import { db } from '../database/connection.ts';
import { neighborhoods } from '../reports/neighborhoods.ts';
import { hasOffensiveWords } from '../validation/profanity.ts';
import { findReport } from '../database/store.ts';
import type { ApiRequest, Sessions } from '../types.ts';

export function communityRoutes(sessions: Sessions) {
  const router = Router();
  router.use(sessions.loadUser, requireUser);

  router.get('/ratings', requireAdmin, (_req, res) => {
    const ratings = db.prepare(`SELECT code, stars, comment FROM ratings
      JOIN reports ON reports.id = ratings.reportId ORDER BY fixedAt DESC`).all();
    res.json({ ratings });
  });

  router.use(requireResident);
  function followed(userId: string) {
    return db.prepare('SELECT neighborhood FROM follows WHERE userId = ? ORDER BY neighborhood')
      .pluck().all(userId);
  }

  router.get('/follows', (req: ApiRequest, res) => {
    res.json({ names: followed(req.user!.id) });
  });

  router.post('/follows', (req: ApiRequest, res) => {
    const { name, follow } = req.body ?? {};
    if (!neighborhoods.some(place => place.name === name) || typeof follow !== 'boolean') {
      return res.status(400).json({ error: 'Invalid neighborhood' });
    }
    const sql = follow ? 'INSERT OR IGNORE INTO follows (userId, neighborhood) VALUES (?, ?)'
      : 'DELETE FROM follows WHERE userId = ? AND neighborhood = ?';
    db.prepare(sql).run(req.user!.id, name);
    res.json({ names: followed(req.user!.id) });
  });

  router.route('/ratings/:code').all((req: ApiRequest, res, next) => {
    const report = findReport(String(req.params.code).toUpperCase());
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.authorId !== req.user!.id) return res.status(403).json({ error: 'Only the author can rate a repair' });
    if (report.status !== 'fixed') return res.status(409).json({ error: 'This report is not fixed' });
    res.locals.reportId = report.id;
    next();
  }).get((_req, res) => {
    const rating = db.prepare('SELECT stars, comment FROM ratings WHERE reportId = ?').get(res.locals.reportId);
    res.json({ rating: rating ?? null });
  }).post((req, res) => {
    const { stars, comment = '' } = req.body ?? {};
    if (!Number.isInteger(stars) || stars < 1 || stars > 5 || typeof comment !== 'string' || comment.length > 500) {
      return res.status(400).json({ error: 'Invalid rating' });
    }
    // Staff read these comments, so they follow the same word filter as reports.
    if (hasOffensiveWords(comment)) {
      return res.status(400).json({ error: 'Please remove offensive words from the comment' });
    }
    db.prepare('INSERT OR REPLACE INTO ratings (reportId, stars, comment) VALUES (?, ?, ?)')
      .run(res.locals.reportId, stars, comment.trim());
    res.json({ rating: { stars, comment: comment.trim() } });
  });
  return router;
}
