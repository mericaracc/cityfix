import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { requireResident, requireUser } from '../auth.js';
import { distanceMeters, nearestNeighborhood } from '../neighborhoods.js';
import { addReport, readJson, setSupport } from '../store.js';
import { categories, reportError, reportLocationError } from '../validation.js';

const hourMs = 60 * 60 * 1000;
const dayMs = 24 * hourMs;
const notFound = { error: 'No report with this tracking code' };

// List public fields explicitly so new private fields stay private by default.
function publicReport(report, user) {
  const {
    id, code, title, description, category, status, neighborhood, lat, lng,
    createdAt, history, supporterIds, authorId,
  } = report;
  const result = {
    id, code, title, description, category, status, neighborhood, lat, lng,
    createdAt, history, supporters: supporterIds.length,
  };
  if (user) {
    result.supportedByMe = supporterIds.includes(user.id);
    // Tell people which reports are their own without revealing who wrote the others.
    result.isMine = authorId === user.id;
  }
  return result;
}

function newestFirst(a, b) {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

function reportStats(reports) {
  const fixed = reports.filter(report => report.status === 'fixed');
  const timed = fixed.filter(report => report.fixedAt);
  let totalDays = 0;
  for (const report of timed) {
    totalDays += (Date.parse(report.fixedAt) - Date.parse(report.createdAt)) / dayMs;
  }

  return {
    total: reports.length,
    fixed: fixed.length,
    open: reports.filter(report => report.status === 'open').length,
    inProgress: reports.filter(report => report.status === 'in_progress').length,
    avgDaysToFix: timed.length ? Number((totalDays / timed.length).toFixed(1)) : 0,
  };
}

function trimmed(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function reportRoutes(dbFile, sessions) {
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
        stats: reportStats(reports),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireUser, requireResident, async (req, res, next) => {
    const title = trimmed(req.body.title);
    const description = trimmed(req.body.description);
    const category = trimmed(req.body.category);
    const { lat, lng } = req.body;
    const error = reportError(title, description, category, lat, lng);
    if (error) return res.status(400).json({ error });

    const authorId = req.user.id;
    const now = Date.now();
    // Only count this resident's reports from the last hour.
    let count = 0;
    for (const [id, entry] of creations) {
      if (entry.at <= now - hourMs) creations.delete(id);
      else if (entry.authorId === authorId) count++;
    }
    if (count >= 10) {
      return res.status(429).json({ error: 'You can create up to 10 reports per hour' });
    }
    // Reserve a slot before awaiting the write so simultaneous requests count too.
    const id = randomUUID();
    creations.set(id, { authorId, at: now });

    try {
      const createdAt = new Date(now).toISOString();
      const report = await addReport(dbFile, {
        id, title, description, category, lat, lng, authorId, createdAt,
        status: 'open',
        neighborhood: nearestNeighborhood(lat, lng),
        supporterIds: [],
        history: [{ status: 'open', at: createdAt, note: 'Report received' }],
      });
      res.status(201).json({ report: publicReport(report, req.user) });
    } catch (error) {
      // A failed write should not cost the resident a report.
      creations.delete(id);
      next(error);
    }
  });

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
      if (!report) return res.status(404).json(notFound);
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
      if (!report) return res.status(404).json(notFound);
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
