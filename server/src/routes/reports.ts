import { prisma } from '../db.ts';
import type { ApiRequest, Sessions } from '../types.ts';
import type { Category } from '../generated/prisma/client.ts';
import { Router, type Response, type NextFunction } from 'express';
import { isNewAccount, requireResident, requireUser, tooNewAccount } from '../auth.ts';
import { distanceMeters, nearestNeighborhood } from '../neighborhoods.ts';
import { publicReport, reportNotFound } from '../publicReport.ts';
import { avgDaysToFix, statusCounts } from '../reportStats.ts';
import { addReport, markStillBroken, reportDetails, setSupport } from '../store.ts';
import { withPhoto } from '../uploads.ts';
import { isCategory, normalizeCode, reportError, reportLocationError, trimmed } from '../validation.ts';

function coordinate(value: unknown, form: boolean) {
  // FormData sends numbers as text. JSON must supply actual numbers.
  if (form) return Number(trimmed(value));
  return typeof value === 'number' ? value : NaN;
}

export function reportRoutes(sessions: Sessions, uploadsDir: string) {
  const router = Router();
  router.use(sessions.loadUser);

  router.get('/', async (req: ApiRequest, res, next) => {
    const { category } = req.query;
    if (category !== undefined && !isCategory(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    try {
      const reports = await prisma.report.findMany({
        where: { category }, include: reportDetails(req.user?.id), orderBy: { createdAt: 'desc' },
      });
      res.json({
        reports: reports.map(report => publicReport(report, req.user, req.language)),
        stats: { total: reports.length, ...statusCounts(reports), avgDaysToFix: avgDaysToFix(reports) ?? 0 },
      });
    } catch (error) {
      next(error);
    }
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

    const saved = await addReport({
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
  router.get('/nearby', async (req: ApiRequest, res, next) => {
    const category = trimmed(req.query.category);
    const lat = Number(trimmed(req.query.lat));
    const lng = Number(trimmed(req.query.lng));
    const error = reportLocationError(category, lat, lng);
    if (error) return res.status(400).json({ error });

    try {
      const candidates = await prisma.report.findMany({
        where: { category: category as Category, status: { in: ['open', 'in_progress'] } },
        include: reportDetails(req.user?.id),
        orderBy: { createdAt: 'desc' },
      });
      const reports = candidates.filter(report => distanceMeters(lat, lng, report) <= 150);
      res.json({ reports: reports.map(report => publicReport(report, req.user, req.language)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/mine', requireUser, requireResident, async (req: ApiRequest, res, next) => {
    try {
      const authorId = req.user!.id;
      const reports = await prisma.report.findMany({
        where: { authorId }, include: reportDetails(authorId), orderBy: { createdAt: 'desc' },
      });
      res.json({ reports: reports.map(report => publicReport(report, req.user, req.language)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:code', async (req: ApiRequest, res, next) => {
    try {
      const code = normalizeCode(req.params.code);
      const report = await prisma.report.findUnique({
        where: { code }, include: reportDetails(req.user?.id),
      });
      if (!report) return res.status(404).json(reportNotFound);
      res.json({ report: publicReport(report, req.user, req.language) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:code/still-broken', requireUser, requireResident, async (req: ApiRequest, res, next) => {
    try {
      const code = normalizeCode(req.params.code);
      const result = await markStillBroken(code, req.user!);
      if (!result) return res.status(404).json(reportNotFound);
      if ('tooNew' in result) return res.status(403).json(tooNewAccount);
      if ('notFixed' in result) {
        return res.status(400).json({ error: 'Only fixed reports can be marked as still broken' });
      }
      res.json({ report: publicReport(result.report, req.user, req.language) });
    } catch (error) {
      next(error);
    }
  });

  async function changeSupport(req: ApiRequest, res: Response, next: NextFunction) {
    try {
      const code = normalizeCode(req.params.code);
      const support = req.method === 'POST';
      // Taking support back is always allowed.
      if (support && isNewAccount(req.user!)) return res.status(403).json(tooNewAccount);
      const result = await setSupport(code, req.user!.id, support);
      if (!result) return res.status(404).json(reportNotFound);
      if ('forbidden' in result) {
        return res.status(403).json({ error: 'You cannot support your own report' });
      }
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  router.post('/:code/support', requireUser, requireResident, changeSupport);
  router.delete('/:code/support', requireUser, requireResident, changeSupport);

  return router;
}
