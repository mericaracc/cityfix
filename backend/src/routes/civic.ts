import { Router } from 'express';
import { requireAdmin, requireResident, requireUser } from '../auth/session.ts';
import { db } from '../database/connection.ts';
import type { ApiRequest, Sessions } from '../types.ts';
import { reportLocationError, trimmed } from '../validation/fields.ts';

function today() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
}

function validDay(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day) && day >= today();
}

function eventsForDashboard(user: string) {
  const events = db.prepare(`SELECT activities.*, meetingPoints.lat, meetingPoints.lng,
    count(volunteers.userId) AS participants
    FROM activities
    LEFT JOIN meetingPoints ON meetingPoints.activity = activities.id
    LEFT JOIN volunteers ON volunteers.activity = activities.id
    GROUP BY activities.id ORDER BY finished, day, activities.id`).all() as { id: number }[];
  const registrations = db.prepare('SELECT activity FROM volunteers WHERE userId = ?').all(user) as
    { activity: number }[];
  const joined = new Set(registrations.map(row => row.activity));
  return events.map(event => ({ ...event, joined: Number(joined.has(event.id)) }));
}

function impactForDashboard() {
  return db.prepare(`SELECT count(*) AS completed, total(kg) AS kg,
    total(trees) AS trees, total(hours) AS hours, total(sites) AS sites,
    total(parks) AS parks FROM activities WHERE finished=1`).get();
}

function placesForDashboard(user: string) {
  const places = db.prepare(`SELECT facilities.*, sum(observations.available = 1) AS working,
    sum(observations.available = 0) AS unavailable, max(observations.observed) AS latest
    FROM facilities LEFT JOIN observations ON observations.facility = facilities.id
    GROUP BY facilities.id ORDER BY sample, facilities.id DESC`).all() as { id: number }[];
  const observations = db.prepare('SELECT facility, available FROM observations WHERE userId = ?').all(user) as
    { facility: number; available: number }[];
  const mine = new Map(observations.map(row => [row.facility, row.available]));
  return places.map(place => ({ ...place, mine: mine.get(place.id) ?? null }));
}

export function civicRoutes(sessions: Sessions) {
  const router = Router();
  router.use(sessions.loadUser);
  router.get('/', (req: ApiRequest, res) => {
    const user = req.user?.id ?? '';
    const events = eventsForDashboard(user);
    const places = placesForDashboard(user);
    const impact = impactForDashboard();
    res.json({ events, impact, places, today: today() });
  });

  router.use(requireUser);
  router.post('/events', requireAdmin, (req, res) => {
    const { title, meeting, day, lat, lng } = req.body ?? {};
    if (typeof title !== 'string' || typeof meeting !== 'string' || !validDay(day) || !trimmed(title) || !trimmed(meeting) ||
        title.length > 100 || meeting.length > 160) {
      return res.status(400).json({ error: 'Check the event details and date.' });
    }
    if (typeof lat !== 'number' || typeof lng !== 'number' || reportLocationError('accessibility', lat, lng)) {
      return res.status(400).json({ error: 'Pick a location inside Sarajevo' });
    }
    const result = db.prepare('INSERT INTO activities(title,meeting,day) VALUES (?,?,?)')
      .run(title.trim(), meeting.trim(), day);
    const id = result.lastInsertRowid;
    try {
      db.prepare('INSERT INTO meetingPoints VALUES (?,?,?)').run(id, lat, lng);
    } catch (error) {
      db.prepare('DELETE FROM activities WHERE id = ?').run(id);
      throw error;
    }
    res.status(201).json({ id });
  });

  router.post('/events/:id/join', requireResident, (req: ApiRequest, res) => {
    const event = db.prepare('SELECT day,finished FROM activities WHERE id=?')
      .get(req.params.id) as { day: string; finished: number } | undefined;
    if (!event) return res.sendStatus(404);
    if (event.finished || event.day < today()) return res.status(409).json({ error: 'Registration closed' });
    const join = req.body?.join;
    if (typeof join !== 'boolean') return res.sendStatus(400);
    db.prepare(join ? 'INSERT OR IGNORE INTO volunteers VALUES (?,?)'
      : 'DELETE FROM volunteers WHERE activity=? AND userId=?').run(req.params.id, req.user!.id);
    res.sendStatus(204);
  });

  router.post('/events/:id/finish', requireAdmin, (req, res) => {
    const { kg, trees, hours, sites, parks } = req.body ?? {};
    const values = [kg, trees, hours, sites, parks];
    if (!values.every(n => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100000)) {
      return res.status(400).json({ error: 'Enter whole numbers from 0 to 100000.' });
    }
    const result = db.prepare(`UPDATE activities SET finished=1,kg=?,trees=?,hours=?,sites=?,parks=?
      WHERE id=? AND finished=0 AND day<=?`).run(...values, req.params.id, today());
    if (!result.changes) return res.status(409).json({ error: 'Cannot complete this event.' });
    res.sendStatus(204);
  });

  router.post('/places', requireAdmin, (req, res) => {
    const { name, kind, lat, lng } = req.body ?? {};
    if (typeof lat !== 'number' || typeof lng !== 'number' || typeof kind !== 'string' ||
        typeof name !== 'string' || !trimmed(name) || name.length > 100 || reportLocationError('accessibility', lat, lng) ||
        !['Ramp', 'Lift', 'Accessible parking', 'Accessible toilet'].includes(kind)) {
      return res.status(400).json({ error: 'Check the facility details.' });
    }
    const result = db.prepare('INSERT INTO facilities(name,kind,lat,lng) VALUES (?,?,?,?)')
      .run(name.trim(), kind, lat, lng);
    res.status(201).json({ id: result.lastInsertRowid });
  });

  router.post('/places/:id', requireResident, (req: ApiRequest, res) => {
    const available = req.body?.available;
    if (typeof available !== 'boolean') return res.sendStatus(400);
    if (!db.prepare('SELECT 1 FROM facilities WHERE id=?').get(req.params.id)) return res.sendStatus(404);
    db.prepare('INSERT OR REPLACE INTO observations VALUES (?,?,?,?)')
      .run(req.params.id, req.user!.id, Number(available), new Date().toISOString());
    res.sendStatus(204);
  });
  return router;
}
