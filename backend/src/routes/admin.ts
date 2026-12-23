import { rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { broadcastAlert } from '../notifications/notifications.ts';
import { db } from '../database/database.ts';
import type { ApiRequest, Report, Sessions } from '../types.ts';
import { Router } from 'express';
import { requireAdmin, requireUser } from '../auth/auth.ts';
import { publicReport, reportNotFound } from '../reports/publicReport.ts';
import { countRows, deleteReport, reportDetails, reviewReportPhoto, updateReportStatus } from '../database/store.ts';
import { withPhoto } from '../uploads/uploads.ts';
import { isCategory, isStatus, normalizeCode, statuses, trimmed } from '../validation/validation.ts';

export function adminRoutes(sessions: Sessions, uploadsDir: string) {
  const router = Router();
  // Check the session and role before any admin handler can read data or accept a photo.
  router.use(sessions.loadUser, requireUser, requireAdmin);

  router.post('/alert', (req, res) => {
    const message = trimmed(req.body?.message);
    if (!message || message.length > 300) {
      return res.status(400).json({ error: 'Enter a message of up to 300 characters.' });
    }
    res.json({ sent: broadcastAlert(message) });
  });

  router.get('/summary', (_req, res) => {
    const reports = db.prepare('SELECT status, category, photoStatus FROM reports').all() as
      Pick<Report, 'status' | 'category' | 'photoStatus'>[];
    const residents = countRows('SELECT COUNT(*) AS count FROM users WHERE role = ?', 'resident');
    const admins = countRows('SELECT COUNT(*) AS count FROM users WHERE role = ?', 'admin');
    const byStatus = { open: 0, in_progress: 0, fixed: 0 };
    const byCategory = { roads: 0, garbage: 0, streetlights: 0, accessibility: 0, icy_roads: 0 };
    let photosToReview = 0;
    for (const report of reports) {
      byStatus[report.status] += 1;
      byCategory[report.category] += 1;
      if (report.photoStatus === 'pending') photosToReview += 1;
    }
    res.json({
      counts: { byStatus, byCategory },
      photosToReview,
      users: { residents, admins },
    });
  });

  router.get('/reports', (req: ApiRequest, res) => {
    const { status, category } = req.query;
    if (status !== undefined && !isStatus(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (category !== undefined && !isCategory(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }

    const rows = db.prepare('SELECT * FROM reports').all() as Report[];
    const queue = rows
      .filter(report => (status === undefined || report.status === status) &&
        (category === undefined || report.category === category))
      .map(report => reportDetails(report, req.user!.id));
    // Open first, then in progress, then fixed. More support first, then the longest waiting.
    queue.sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status) ||
      b.supporters - a.supporters || a.createdAt.localeCompare(b.createdAt));
    res.json({ reports: queue.map(report => publicReport(report, req.user, req.language)) });
  });

  async function changeStatus(req: ApiRequest, afterPhoto: string | null) {
    const { status } = req.body;
    const note = trimmed(req.body.note);
    if (!isStatus(status)) {
      return { status: 400, error: 'Invalid status' };
    }
    if (afterPhoto && status !== 'fixed') {
      return { status: 400, error: 'An after photo can only be added when marking fixed' };
    }
    if (note.length < 3 || note.length > 200) {
      return { status: 400, error: 'Add a short note for the citizen (3–200 characters)' };
    }

    const code = normalizeCode(req.params.code);
    const result = updateReportStatus(code, req.user!, { status, note, afterPhoto });
    if (!result) return { status: 404, ...reportNotFound };
    if ('unchanged' in result) return { status: 400, error: 'Report already has this status' };
    const { report, replacedPhoto } = result;
    // The database now points at the new photo, so the old file is no longer used.
    if (replacedPhoto) {
      await rm(join(uploadsDir, basename(replacedPhoto)), { force: true })
        .catch(error => console.error('Could not remove previous repair photo', error));
    }
    return { status: 200, report: publicReport(report, req.user, req.language) };
  }

  router.patch('/reports/:code', withPhoto(uploadsDir, 'afterPhoto', changeStatus));

  router.patch('/reports/:code/photo', async (req: ApiRequest, res, next) => {
    const { action } = req.body;
    if (action !== 'approve' && action !== 'remove') {
      return res.status(400).json({ error: 'Invalid photo action' });
    }
    try {
      const code = normalizeCode(req.params.code);
      const result = reviewReportPhoto(code, action, req.user!);
      if (!result) return res.status(404).json(reportNotFound);
      if ('notPending' in result) {
        return res.status(400).json({ error: 'This report has no photo waiting for review' });
      }
      const { report, removedPhoto } = result;
      // Keep the file until the report and notification are safely saved.
      if (removedPhoto) await rm(join(uploadsDir, basename(removedPhoto)), { force: true });
      res.json({ report: publicReport(report, req.user, req.language) });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/reports/:code', async (req: ApiRequest, res, next) => {
    try {
      const result = deleteReport(normalizeCode(req.params.code));
      if (!result) return res.status(404).json(reportNotFound);
      // No row points at these files any more.
      for (const photo of result.photos) await rm(join(uploadsDir, basename(photo)), { force: true });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
