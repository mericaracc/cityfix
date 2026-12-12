import { rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { Router } from 'express';
import { requireAdmin, requireUser } from '../auth.js';
import { publicReport, reportNotFound } from '../publicReport.js';
import { readJson, reviewReportPhoto, updateReportStatus } from '../store.js';
import { withPhoto } from '../uploads.js';
import { categories, normalizeCode, trimmed } from '../validation.js';

const statusOrder = ['open', 'in_progress', 'fixed'];

function queueOrder(a, b) {
  if (a.status !== b.status) return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
  if (a.supporters !== b.supporters) return b.supporters - a.supporters;
  // For equal support, the report waiting longest comes first.
  return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

export function adminRoutes(dbFile, sessions, uploadsDir) {
  const router = Router();
  const adminOnly = [sessions.loadUser, requireUser, requireAdmin];

  router.get('/summary', adminOnly, async (req, res, next) => {
    try {
      const { reports, users } = await readJson(dbFile);
      const byStatus = { open: 0, in_progress: 0, fixed: 0 };
      const byCategory = { roads: 0, garbage: 0, streetlights: 0, accessibility: 0 };
      let photosToReview = 0;
      for (const report of reports) {
        byStatus[report.status] += 1;
        byCategory[report.category] += 1;
        if (report.photoStatus === 'pending') photosToReview += 1;
      }
      res.json({
        counts: { byStatus, byCategory },
        photosToReview,
        users: {
          residents: users.filter(user => user.role === 'resident').length,
          admins: users.filter(user => user.role === 'admin').length,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/reports', adminOnly, async (req, res, next) => {
    const { status, category } = req.query;
    if (status !== undefined && !statusOrder.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (category !== undefined && !categories.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }

    try {
      const data = await readJson(dbFile);
      const reports = data.reports
        .filter(report => !status || report.status === status)
        .filter(report => !category || report.category === category)
        .map(report => publicReport(report, req.user, req.language))
        .sort(queueOrder);
      res.json({ reports });
    } catch (error) {
      next(error);
    }
  });

  async function changeStatus(req, afterPhoto) {
    const { status } = req.body;
    const note = trimmed(req.body.note);
    if (!statusOrder.includes(status)) {
      return { status: 400, error: 'Invalid status' };
    }
    if (afterPhoto && status !== 'fixed') {
      return { status: 400, error: 'An after photo can only be added when marking fixed' };
    }
    if (note.length < 3 || note.length > 200) {
      return { status: 400, error: 'Add a short note for the citizen (3–200 characters)' };
    }

    const code = normalizeCode(req.params.code);
    const { report, unchanged, replacedPhoto } = await updateReportStatus(dbFile, code, req.user, { status, note, afterPhoto });
    if (unchanged) return { status: 400, error: 'Report already has this status' };
    if (!report) return { status: 404, ...reportNotFound };
    // The database now points at the new photo, so the old file is no longer used.
    if (replacedPhoto) await rm(join(uploadsDir, basename(replacedPhoto)), { force: true });
    return { status: 200, report: publicReport(report, req.user, req.language) };
  }

  router.patch('/reports/:code', adminOnly, withPhoto(uploadsDir, 'afterPhoto', changeStatus));

  router.patch('/reports/:code/photo', adminOnly, async (req, res, next) => {
    const { action } = req.body;
    if (action !== 'approve' && action !== 'remove') {
      return res.status(400).json({ error: 'Invalid photo action' });
    }
    try {
      const code = normalizeCode(req.params.code);
      const { report, notPending, removedPhoto } = await reviewReportPhoto(dbFile, code, action);
      if (notPending) return res.status(400).json({ error: 'This report has no photo waiting for review' });
      if (!report) return res.status(404).json(reportNotFound);
      // Keep the file until the report and notification are safely saved.
      if (removedPhoto) await rm(join(uploadsDir, basename(removedPhoto)), { force: true });
      res.json({ report: publicReport(report, req.user, req.language) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
