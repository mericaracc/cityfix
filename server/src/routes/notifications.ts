import { prisma } from '../db.ts';
import type { ApiRequest, Sessions } from '../types.ts';
import { Router } from 'express';
import { requireUser } from '../auth.ts';
import { newestFirst, publicNotification } from '../notifications.ts';
import { markNotificationsRead } from '../store.ts';

export function notificationRoutes(sessions: Sessions) {
  const router = Router();
  router.use(sessions.loadUser, requireUser);

  router.get('/', async (req: ApiRequest, res, next) => {
    try {
      const userId = req.user!.id;
      const [own, unread] = await prisma.$transaction([
        prisma.notification.findMany({ where: { userId }, orderBy: newestFirst, take: 20 }),
        prisma.notification.count({ where: { userId, read: false } }),
      ]);
      res.json({
        notifications: own.map(item => publicNotification(item, req.language)),
        unread,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/read', async (req: ApiRequest, res, next) => {
    try {
      await markNotificationsRead(req.user!.id);
      res.json({ unread: 0 });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
