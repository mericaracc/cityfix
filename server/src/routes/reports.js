import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { requireResident, requireUser } from '../auth.js';
import { distanceMeters, nearestNeighborhood } from '../neighborhoods.js';
import { publicReport, reportNotFound } from '../publicReport.js';
import { avgDaysToFix, statusCounts } from '../reportStats.js';
import { addReport, markStillBroken, readJson, setSupport } from '../store.js';
import { withPhoto } from '../uploads.js';
import { categories, reportError, reportLocationError } from '../validation.js';

const hourMs = 60 * 60 * 1000;

function newestFirst(a, b) {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

function trimmed(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function reportRoutes(dbFile, sessions, uploadsDir) {
  const router = Router();
  const creations = new Map();
  router.use(sessions.loadUser);

  router.get('/', async (req, res, next) => {
    const { category } = req.query;
    if (category !== undefined && !categories.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    try {
      const data = await readJson(dbFile);
      const reports = data.reports.filter(report => !category || report.category === category);
      reports.sort(newestFirst);
      res.json({
        reports: reports.map(report => publicReport(report, req.user)),
        stats: { total: reports.length, ...statusCounts(reports), avgDaysToFix: avgDaysToFix(reports) ?? 0 },
      });
    } catch (error) {
      next(error);
    }
  });

  async function createReport(req, photo) {
    const title = trimmed(req.body.title);
    const description = trimmed(req.body.description);
    const category = trimmed(req.body.category);
    // FormData sends numbers as text. JSON must still supply actual numbers.
    const form = req.is('multipart/form-data');
    const lat = form ? Number(trimmed(req.body.lat)) : req.body.lat;
    const lng = form ? Number(trimmed(req.body.lng)) : req.body.lng;
    const error = reportError(title, description, category, lat, lng);
    if (error) return { status: 400, error };

    const authorId = req.user.id;
    const now = Date.now();
    // Only count this resident's reports from the last hour.
    let count = 0;
    for (const [id, entry] of creations) {
      if (entry.at <= now - hourMs) creations.delete(id);
      else if (entry.authorId === authorId) count++;
    }
    if (count >= 10) {
      return { status: 429, error: 'You can create up to 10 reports per hour' };
    }
    // Reserve a slot before awaiting the write so simultaneous requests count too.
    const id = randomUUID();
    creations.set(id, { authorId, at: now });

    try {
      const createdAt = new Date(now).toISOString();
      const report = await addReport(dbFile, {
        id, title, description, category, lat, lng, authorId, createdAt,
        photo, afterPhoto: null,
        status: 'open',
        neighborhood: nearestNeighborhood(lat, lng),
        supporterIds: [],
        stillBrokenIds: [],
        history: [{ status: 'open', at: createdAt, note: 'Report received' }],
      });
      return { status: 201, report: publicReport(report, req.user) };
    } catch (error) {
      // A failed write should not cost the resident a report.
      creations.delete(id);
      throw error;
    }
  }

  router.post('/', requireUser, requireResident, withPhoto(uploadsDir, 'photo', createReport));

  // Keep these named routes before /:code so Express doesn't treat them as codes.
  router.get('/nearby', async (req, res, next) => {
    const category = trimmed(req.query.category);
    const lat = Number(trimmed(req.query.lat));
    const lng = Number(trimmed(req.query.lng));
    const error = reportLocationError(category, lat, lng);
    if (error) return res.status(400).json({ error });

    try {
      const data = await readJson(dbFile);
      const reports = data.reports.filter(report =>
        report.category === category &&
        (report.status === 'open' || report.status === 'in_progress') &&
        distanceMeters(lat, lng, report) <= 150
      );
      res.json({ reports: reports.map(report => publicReport(report, req.user)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/mine', requireUser, requireResident, async (req, res, next) => {
    try {
      const data = await readJson(dbFile);
      const reports = data.reports.filter(report => report.authorId === req.user.id);
      reports.sort(newestFirst);
      res.json({ reports: reports.map(report => publicReport(report, req.user)) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:code', async (req, res, next) => {
    try {
      const code = req.params.code.trim().toUpperCase();
      const { reports } = await readJson(dbFile);
      const report = reports.find(item => item.code === code);
      if (!report) return res.status(404).json(reportNotFound);
      res.json({ report: publicReport(report, req.user) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:code/still-broken', requireUser, requireResident, async (req, res, next) => {
    try {
      const code = req.params.code.trim().toUpperCase();
      const { report, notFixed } = await markStillBroken(dbFile, code, req.user);
      if (notFixed) {
        return res.status(400).json({ error: 'Only fixed reports can be marked as still broken' });
      }
      if (!report) return res.status(404).json(reportNotFound);
      res.json({ report: publicReport(report, req.user) });
    } catch (error) {
      next(error);
    }
  });

  async function changeSupport(req, res, next) {
    try {
      const code = req.params.code.trim().toUpperCase();
      const support = req.method === 'POST';
      const { report, forbidden } = await setSupport(dbFile, code, req.user.id, support);
      if (forbidden) {
        return res.status(403).json({ error: 'You cannot support your own report' });
      }
      if (!report) return res.status(404).json(reportNotFound);
      const { supporters, supportedByMe } = publicReport(report, req.user);
      res.json({ supporters, supportedByMe });
    } catch (error) {
      next(error);
    }
  }

  router.post('/:code/support', requireUser, requireResident, changeSupport);
  router.delete('/:code/support', requireUser, requireResident, changeSupport);

  return router;
}
