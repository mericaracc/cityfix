import { Router } from 'express';
import { requireUser } from '../auth.js';
import { newestFirst, publicNotification } from '../notifications.js';
import { markNotificationsRead, readJson } from '../store.js';

export function notificationRoutes(dbFile, sessions) {
  const router = Router();
  router.use(sessions.loadUser, requireUser);

  router.get('/', async (req, res, next) => {
    try {
      const { notifications = [] } = await readJson(dbFile);
      const own = notifications.filter(item => item.userId === req.user.id);
      res.json({
        notifications: own.sort(newestFirst).slice(0, 20).map(item => publicNotification(item, req.language)),
        unread: own.filter(item => !item.read).length,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/read', async (req, res, next) => {
    try {
      await markNotificationsRead(dbFile, req.user.id);
      res.json({ unread: 0 });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
