import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import { createSessions } from './auth.js';
import { defaultDbFile } from './store.js';
import { defaultUploadsDir } from './uploads.js';
import { adminRoutes } from './routes/admin.js';
import { authRoutes } from './routes/auth.js';
import { notificationRoutes } from './routes/notifications.js';
import { reportRoutes } from './routes/reports.js';
import { statusRoutes } from './routes/status.js';

function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.status >= 400 && error.status < 500) {
    const message = error.type === 'entity.parse.failed' ? 'Invalid JSON' : 'Invalid request';
    return res.status(error.status).json({ error: message });
  }
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}

export function createApp({ dbFile = defaultDbFile, uploadsDir = defaultUploadsDir } = {}) {
  const app = express();
  const sessions = createSessions(dbFile);
  app.disable('x-powered-by');
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api', (req, res, next) => {
    // Without a header Express would pick the first offered language.
    req.language = req.get('Accept-Language') && req.acceptsLanguages('bs', 'en') === 'bs' ? 'bs' : 'en';
    res.vary('Accept-Language');
    next();
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes(dbFile, sessions));
  app.use('/api/notifications', notificationRoutes(dbFile, sessions));
  app.use('/api/reports', reportRoutes(dbFile, sessions, uploadsDir));
  app.use('/api/admin', adminRoutes(dbFile, sessions, uploadsDir));
  app.use('/api/status', statusRoutes(dbFile, sessions));
  // Unknown API requests must never receive the SPA's HTML.
  app.use('/api', notFound);

  // Every photo gets a new URL, so cached copies never need to change.
  app.use('/uploads', express.static(uploadsDir, {
    maxAge: '1y',
    immutable: true,
    index: false,
    redirect: false,
    setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }), notFound);

  // After `npm run build`, `npm start` serves the whole site from this one server.
  // Skipped when NODE_ENV is "test", so the API tests never depend on a local build.
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  const index = dist + 'index.html';
  if (process.env.NODE_ENV !== 'test' && existsSync(index)) {
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(index));
  }

  app.use(notFound);
  app.use(handleError);
  return app;
}
