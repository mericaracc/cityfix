import { rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { prisma } from '../db.ts';
import type { ApiRequest, Sessions } from '../types.ts';
import { Router, type RequestHandler } from 'express';
import { requireAdmin, requireUser } from '../auth.ts';
import { publicReport, reportNotFound } from '../publicReport.ts';
import { reportDetails, reviewReportPhoto, updateReportStatus } from '../store.ts';
import { withPhoto } from '../uploads.ts';
import { isCategory, isStatus, normalizeCode, trimmed } from '../validation.ts';

export function adminRoutes(sessions: Sessions, uploadsDir: string) {
  const router = Router();
  const adminOnly: RequestHandler[] = [sessions.loadUser, requireUser, requireAdmin];

  router.get('/summary', ...adminOnly, async (_req, res, next) => {
    try {
      const [reports, residents, admins] = await prisma.$transaction([
        prisma.report.findMany({ select: { status: true, category: true, photoStatus: true } }),
        prisma.user.count({ where: { role: 'resident' } }),
        prisma.user.count({ where: { role: 'admin' } }),
      ]);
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
        users: { residents, admins },
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/reports', ...adminOnly, async (req: ApiRequest, res, next) => {
    const { status, category } = req.query;
    if (status !== undefined && !isStatus(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (category !== undefined && !isCategory(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }

    try {
      const queue = await prisma.report.findMany({
        where: { status, category },
        include: reportDetails(req.user!.id),
        // The enum follows queue order. Break support ties by longest waiting.
        orderBy: [{ status: 'asc' }, { supports: { _count: 'desc' } }, { createdAt: 'asc' }],
      });
      const reports = queue.map(report => publicReport(report, req.user, req.language));
      res.json({ reports });
    } catch (error) {
      next(error);
    }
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
    const result = await updateReportStatus(code, req.user!, { status, note, afterPhoto });
    if (!result) return { status: 404, ...reportNotFound };
    if ('unchanged' in result) return { status: 400, error: 'Report already has this status' };
    const { report, replacedPhoto } = result;
    // The database now points at the new photo, so the old file is no longer used.
    if (replacedPhoto) await rm(join(uploadsDir, basename(replacedPhoto)), { force: true });
    return { status: 200, report: publicReport(report, req.user, req.language) };
  }

  router.patch('/reports/:code', ...adminOnly, withPhoto(uploadsDir, 'afterPhoto', changeStatus));

  router.patch('/reports/:code/photo', ...adminOnly, async (req: ApiRequest, res, next) => {
    const { action } = req.body;
    if (action !== 'approve' && action !== 'remove') {
      return res.status(400).json({ error: 'Invalid photo action' });
    }
    try {
      const code = normalizeCode(req.params.code);
      const result = await reviewReportPhoto(code, action, req.user!);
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

  return router;
}
