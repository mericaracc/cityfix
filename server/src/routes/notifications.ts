import { db } from '../database.ts';
import type { ApiRequest, Notification, Sessions } from '../types.ts';
import { Router } from 'express';
import { requireUser } from '../auth.ts';
import { publicNotification } from '../notifications.ts';
import { countRows, markNotificationsRead } from '../store.ts';

export function notificationRoutes(sessions: Sessions) {
  const router = Router();
  router.get('/public', (_req, res) => {
    const alerts = db.prepare(`SELECT id, note, at FROM notifications
      WHERE userId = 'public:alerts' AND status = 'alert' AND code = ''
      ORDER BY at DESC, id DESC LIMIT 20`).all();
    res.json({ alerts });
  });

  router.use(sessions.loadUser, requireUser);

  router.get('/', (req: ApiRequest, res) => {
    const userId = req.user!.id;
    const own = db.prepare('SELECT * FROM notifications WHERE userId = ? ORDER BY at DESC, id DESC LIMIT 20')
      .all(userId) as Notification[];
    const unread = countRows('SELECT COUNT(*) AS count FROM notifications WHERE userId = ? AND read = 0', userId);
    res.json({
      notifications: own.map(item => publicNotification(item, req.language)),
      unread,
    });
  });

  router.post('/read', (req: ApiRequest, res) => {
    markNotificationsRead(req.user!.id);
    res.json({ unread: 0 });
  });

  return router;
}
