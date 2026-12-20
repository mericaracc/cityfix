import { Router } from 'express';
import { requireAdmin, requireUser } from '../auth.ts';
import { db } from '../database.ts';
import { neighborhoods } from '../neighborhoods.ts';
import type { ApiRequest, Sessions } from '../types.ts';
import { trimmed } from '../validation.ts';

// Use Sarajevo wall-clock minutes for both staff input and publication.
function validMinute(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return false;
  const date = new Date(value + ':00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

export function alertRoutes(sessions: Sessions) {
  const router = Router();
  router.use(sessions.loadUser);
  router.get('/', (req: ApiRequest, res) => {
    const now = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Sarajevo' })
      .slice(0, 16).replace(' ', 'T');
    const alerts = db.prepare(`SELECT *, CASE WHEN starts > ? THEN 'scheduled'
      WHEN ends <= ? THEN 'archive' ELSE 'active' END AS state
      FROM cityAlerts WHERE starts <= ? OR ? = 1
      ORDER BY level='critical' DESC, level='warning' DESC, starts DESC, id DESC`)
      .all(now, now, now, Number(req.user?.role === 'admin'));
    res.set('Cache-Control', 'private, no-store').json({ alerts, now });
  });

  router.use(requireUser, requireAdmin);
  router.post('/', (req, res) => {
    const { id, level, neighborhood, starts, ends } = req.body ?? {};
    const title = trimmed(req.body?.title);
    const message = trimmed(req.body?.message);
    if (!title || title.length > 100 || !message || message.length > 1200 ||
        !['info', 'warning', 'critical'].includes(level) ||
        (neighborhood !== '' && !neighborhoods.some(n => n.name === neighborhood)) ||
        !validMinute(starts) || !validMinute(ends) || ends <= starts ||
        (id !== undefined && (!Number.isSafeInteger(id) || id < 1))) {
      return res.status(400).json({ error: 'Check alert fields and time range.' });
    }
    const fields = [title, message, level, neighborhood, starts, ends];
    if (id !== undefined) {
      const result = db.prepare(`UPDATE cityAlerts SET title=?, message=?, level=?, neighborhood=?,
        starts=?, ends=? WHERE id=?`).run(...fields, id);
      if (!result.changes) return res.status(404).json({ error: 'Alert not found' });
      return res.json({ id });
    }
    const result = db.prepare(`INSERT INTO cityAlerts(title,message,level,neighborhood,starts,ends)
      VALUES (?,?,?,?,?,?)`).run(...fields);
    res.status(201).json({ id: result.lastInsertRowid });
  });
  router.delete('/:id', (req, res) => {
    if (!db.prepare('DELETE FROM cityAlerts WHERE id=?').run(req.params.id).changes) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    res.status(204).end();
  });
  return router;
}
