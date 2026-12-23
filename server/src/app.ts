import { db } from './database/database.ts';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import { createSessions } from './auth/auth.ts';
import type { NextFunction, Request, Response } from 'express';
import type { ApiRequest } from './types.ts';
import { defaultUploadsDir } from './uploads/uploads.ts';
import { civicRoutes } from './routes/civic.ts';
import { adminRoutes } from './routes/admin.ts';
import { authRoutes } from './routes/auth.ts';
import { notificationRoutes } from './routes/notifications.ts';
import { reportRoutes } from './routes/reports.ts';
import { statusRoutes } from './routes/status.ts';
import { communityRoutes } from './routes/community.ts';
import { weatherRoutes } from './routes/weather.ts';

function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Not found' });
}

function handleError(error: { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);
  if (error.status && error.status >= 400 && error.status < 500) {
    const message = error.type === 'entity.parse.failed' ? 'Invalid JSON' : 'Invalid request';
    return res.status(error.status).json({ error: message });
  }
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}

export function createApp({ uploadsDir = defaultUploadsDir } = {}) {
  const app = express();
  const sessions = createSessions();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api', (req: ApiRequest, res, next) => {
    // Without a header Express would pick the first offered language.
    req.language = req.get('Accept-Language') && req.acceptsLanguages('bs', 'en') === 'bs' ? 'bs' : 'en';
    res.vary('Accept-Language');
    next();
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes(sessions));
  app.use('/api/notifications', notificationRoutes(sessions));
  app.use('/api/reports', reportRoutes(sessions, uploadsDir));
  app.use('/api/admin', adminRoutes(sessions, uploadsDir));
  app.use('/api/status', statusRoutes(sessions));
  app.use('/api/civic', civicRoutes(sessions));
  app.use('/api/community', communityRoutes(sessions));
  app.use('/api/weather', weatherRoutes());
  // Unknown API requests must never receive the SPA's HTML.
  app.use('/api', notFound);

  // Check the stored URL before serving bytes, including direct links and HEAD requests.
  app.get('/uploads/:name', sessions.loadUser, (req: ApiRequest, res, next) => {
    const name = String(req.params.name);
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|webp|png)$/i.test(name)) return notFound(req, res);
    const url = '/uploads/' + name;
    const photo = db.prepare(`SELECT 1 FROM reports WHERE afterPhoto = ? OR
      (photo = ? AND (photoStatus IS NULL OR photoStatus = 'approved' OR authorId = ? OR ? = 'admin'))`)
      .get(url, url, req.user?.id ?? null, req.user?.role ?? '');
    res.set('Cache-Control', 'private, no-store');
    if (!photo) return notFound(req, res);
    res.set('X-Content-Type-Options', 'nosniff');
    res.sendFile(name, { root: uploadsDir, cacheControl: false }, err => {
      if (err) next(err);
    });
  });
  app.use('/uploads', notFound);

  // After `npm run build`, `npm start` serves the whole site from this one server.
  // Skipped when NODE_ENV is "test", so the API tests never depend on a local build.
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  const index = dist + 'index.html';
  if (process.env.NODE_ENV !== 'test' && existsSync(index)) {
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(index));
  }

  app.use(notFound);
  app.use(handleError);
  return app;
}
