import { existsSync } from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { CLIENT_DIST, UPLOADS_DIR } from './config.js';
import { attachUser } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { exportRouter } from './routes/export.js';
import { issuesRouter } from './routes/issues.js';
import { statsRouter } from './routes/stats.js';

/** Builds the Express app without starting it, so tests can call it through supertest. */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api', attachUser); // sets req.user when a valid "Authorization: Bearer" token is sent
  app.use('/api/auth', authRouter);
  app.use('/api/issues', issuesRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api', exportRouter); // /api/export.json and /api/export.csv (open data)
  // Unknown API paths and missing photos get a JSON 404, never the React page.
  app.use(['/api', '/uploads'], notFound);

  // After `npm run build`, serve the React app. Any other GET path returns
  // index.html so that React Router can handle routes like /issues/123.
  if (existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
