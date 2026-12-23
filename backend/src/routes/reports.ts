import { rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { db } from '../database/database.ts';
import type { ApiRequest, Category, Report, Sessions } from '../types.ts';
import { Router, type Response } from 'express';
import { isNewAccount, requireResident, requireUser, tooNewAccount } from '../auth/auth.ts';
import { distanceMeters, nearestNeighborhood } from '../reports/neighborhoods.ts';
import { publicReport, reportNotFound } from '../reports/publicReport.ts';
import { avgDaysToFix, statusCounts } from '../reports/reportStats.ts';
import { addReport, deleteReport, findReport, markStillBroken, reportDetails, setSupport } from '../database/store.ts';
import { withPhoto } from '../uploads/uploads.ts';
import { isCategory, normalizeCode, reportError, reportLocationError, trimmed } from '../validation/validation.ts';

function coordinate(value: unknown, form: boolean) {
  // FormData sends numbers as text. JSON must supply actual numbers.
  if (form) return Number(trimmed(value));
  return typeof value === 'number' ? value : NaN;
}

// The same comma-separated codes work with JSON and multipart photo uploads.
function validChoices(value: unknown, allowed: string[]): value is string {
  if (typeof value !== 'string' || value.length > 100) return false;
  if (!value) return true;
  const choices = value.split(',');
  return choices.every(code => allowed.includes(code)) && new Set(choices).size === choices.length;
}

export function reportRoutes(sessions: Sessions, uploadsDir: string) {
  const router = Router();
  router.use(sessions.loadUser);

  router.get('/', (req: ApiRequest, res) => {
    const { category } = req.query;
    if (category !== undefined && !isCategory(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    const rows = category === undefined
      ? db.prepare('SELECT * FROM reports ORDER BY createdAt DESC').all()
      : db.prepare('SELECT * FROM reports WHERE category = ? ORDER BY createdAt DESC').all(category);
    const reports = (rows as Report[]).map(report => reportDetails(report, req.user?.id));
    res.json({
      reports: reports.map(report => publicReport(report, req.user, req.language)),
      stats: { total: reports.length, ...statusCounts(reports), avgDaysToFix: avgDaysToFix(reports) ?? 0 },
    });
  });

  async function createReport(req: ApiRequest, photo: string | null) {
    const title = trimmed(req.body.title);
    const description = trimmed(req.body.description);
    const category = trimmed(req.body.category);
    const form = Boolean(req.is('multipart/form-data'));
    const lat = coordinate(req.body.lat, form);
    const lng = coordinate(req.body.lng, form);
    const { requestId } = req.body;
    const error = reportError(title, description, category, lat, lng, requestId);
    if (error) return { status: 400, error };

    const { affectedGroups = '', accessEffects = '', severity = '' } = req.body;
    if (!validChoices(affectedGroups, ['disabled', 'older', 'children', 'strollers', 'other']) ||
        !validChoices(accessEffects, ['blocked', 'detour', 'fall', 'visibility', 'assistance']) ||
        typeof severity !== 'string' || !['', 'low', 'medium', 'high', 'critical'].includes(severity)) {
      return { status: 400, error: 'Invalid impact or severity' };
    }
    const saved = addReport({
      affectedGroups, accessEffects, severity,
      title, description, category: category as Category, lat, lng, photo,
      requestId: requestId as string | undefined,
      authorId: req.user!.id,
      neighborhood: nearestNeighborhood(lat, lng),
    });
    if ('limited' in saved) {
      return { status: 429, error: 'You can create up to 10 reports per hour' };
    }
    const result = publicReport(saved.report, req.user, req.language);
    if (saved.duplicate) return { status: 200, report: result, duplicate: true };
    return { status: 201, report: result };
  }

  router.post('/', requireUser, requireResident, withPhoto(uploadsDir, 'photo', createReport));

  // Keep these named routes before /:code so Express doesn't treat them as codes.
  router.get('/nearby', (req: ApiRequest, res) => {
    const category = trimmed(req.query.category);
    const lat = Number(trimmed(req.query.lat));
    const lng = Number(trimmed(req.query.lng));
    const error = reportLocationError(category, lat, lng);
    if (error) return res.status(400).json({ error });

    // Open and in-progress reports of the same category.
    const candidates = db.prepare(
      'SELECT * FROM reports WHERE category = ? AND status != ? ORDER BY createdAt DESC',
    ).all(category, 'fixed') as Report[];
    const reports = candidates
      .filter(report => distanceMeters(lat, lng, report) <= 150)
      .map(report => reportDetails(report, req.user?.id));
    res.json({ reports: reports.map(report => publicReport(report, req.user, req.language)) });
  });

  router.get('/mine', requireUser, requireResident, (req: ApiRequest, res) => {
    const authorId = req.user!.id;
    const rows = db.prepare('SELECT * FROM reports WHERE authorId = ? ORDER BY createdAt DESC')
      .all(authorId) as Report[];
    const reports = rows.map(report => reportDetails(report, authorId));
    res.json({ reports: reports.map(report => publicReport(report, req.user, req.language)) });
  });

  router.get('/:code', (req: ApiRequest, res) => {
    const report = findReport(normalizeCode(req.params.code));
    if (!report) return res.status(404).json(reportNotFound);
    res.json({ report: publicReport(reportDetails(report, req.user?.id), req.user, req.language) });
  });

  router.post('/:code/still-broken', requireUser, requireResident, (req: ApiRequest, res) => {
    const code = normalizeCode(req.params.code);
    const result = markStillBroken(code, req.user!);
    if (!result) return res.status(404).json(reportNotFound);
    if ('tooNew' in result) return res.status(403).json(tooNewAccount);
    if ('notFixed' in result) {
      return res.status(400).json({ error: 'Only fixed reports can be marked as still broken' });
    }
    res.json({ report: publicReport(result.report, req.user, req.language) });
  });

  function changeSupport(req: ApiRequest, res: Response) {
    const code = normalizeCode(req.params.code);
    const support = req.method === 'POST';
    // Taking support back is always allowed.
    if (support && isNewAccount(req.user!)) return res.status(403).json(tooNewAccount);
    const result = setSupport(code, req.user!.id, support);
    if (!result) return res.status(404).json(reportNotFound);
    if ('forbidden' in result) {
      return res.status(403).json({ error: 'You cannot support your own report' });
    }
    res.json(result);
  }

  router.post('/:code/support', requireUser, requireResident, changeSupport);
  router.delete('/:code', requireUser, requireResident, async (req: ApiRequest, res, next) => {
    try {
      const code = normalizeCode(req.params.code);
      const report = findReport(code);
      if (!report || report.authorId !== req.user!.id) return res.status(404).json(reportNotFound);
      const removed = deleteReport(code)!;
      for (const photo of removed.photos) await rm(join(uploadsDir, basename(photo)), { force: true });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:code/support', requireUser, requireResident, changeSupport);

  return router;
}
