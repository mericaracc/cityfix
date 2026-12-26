import { randomInt, randomUUID } from 'node:crypto';
import { isNewAccount } from '../auth/session.ts';
import { db } from './connection.ts';
import { notifyNewReport, notifyPhotoRemoval, notifyStatusChange } from '../notifications/inbox.ts';
import type {
  Actor, Change, NewReport, PublicUser, Report, ReportDetails, StatusChange, User,
} from '../types.ts';

// better-sqlite3 is synchronous: each query finishes before the next line of JavaScript runs.
// So no other request can slip in between a check (SELECT) and the write after it.

export function countRows(sql: string, ...values: unknown[]) {
  const row = db.prepare(sql).get(...values) as { count: number };
  return row.count;
}

export function findReport(code: string) {
  return db.prepare('SELECT * FROM reports WHERE code = ?').get(code) as Report | undefined;
}

// Fetch each related table once per batch. Keep the caller's report order and
// avoid multiplying votes when a report has several history and impact rows.
export function reportList(rows: Report[], userId?: string): ReportDetails[] {
  const details: ReportDetails[] = rows.map(report => ({
    ...report, history: [], supporters: 0, stillBroken: 0, supportedByMe: false, stillBrokenByMe: false,
  }));
  // Keep each IN list below the 999-variable limit on older SQLite builds.
  for (let start = 0; start < details.length; start += 500) {
    const batch = details.slice(start, start + 500);
    const reportsById = new Map(batch.map(report => [report.id, report]));
    const ids = batch.map(report => report.id);
    const placeholders = ids.map(() => '?').join(', ');
    const where = 'WHERE reportId IN (' + placeholders + ')';
    const query = { ids, where, reportsById };
    loadHistory(query);
    loadVotes(query, userId);
    loadImpacts(query);
  }
  return details;
}

type ReportBatch = {
  ids: string[];
  where: string;
  reportsById: Map<string, ReportDetails>;
};

function loadHistory({ ids, where, reportsById }: ReportBatch) {
  const history = db.prepare('SELECT * FROM statusChanges ' + where + ' ORDER BY reportId, at, id')
    .all(...ids) as StatusChange[];
  for (const change of history) reportsById.get(change.reportId)!.history.push(change);
}

function loadVotes({ ids, where, reportsById }: ReportBatch, userId?: string) {
  type Vote = { reportId: string; userId: string };
  const supports = db.prepare('SELECT reportId, userId FROM supports ' + where).all(...ids) as Vote[];
  for (const vote of supports) {
    const report = reportsById.get(vote.reportId)!;
    report.supporters++;
    if (vote.userId === userId) report.supportedByMe = true;
  }
  const votes = db.prepare('SELECT reportId, userId FROM stillBrokenVotes ' + where).all(...ids) as Vote[];
  for (const vote of votes) {
    const report = reportsById.get(vote.reportId)!;
    report.stillBroken++;
    if (vote.userId === userId) report.stillBrokenByMe = true;
  }
}

function loadImpacts({ ids, where, reportsById }: ReportBatch) {
  const impacts = db.prepare(`SELECT reportId, severity FROM reportImpact ${where}`)
    .all(...ids) as { reportId: string; severity: string }[];
  if (!impacts.length) return;
  for (const row of impacts) reportsById.get(row.reportId)!.severity = row.severity;
  // Preserve the order of choices in the API's comma-separated strings.
  const groups = db.prepare(`SELECT reportId, groupName FROM reportAffectedGroups ${where} ORDER BY rowid`)
    .all(...ids) as { reportId: string; groupName: string }[];
  for (const row of groups) {
    const report = reportsById.get(row.reportId)!;
    report.affectedGroups = report.affectedGroups ? report.affectedGroups + ',' + row.groupName : row.groupName;
  }
  const effects = db.prepare(`SELECT reportId, effect FROM reportAccessEffects ${where} ORDER BY rowid`)
    .all(...ids) as { reportId: string; effect: string }[];
  for (const row of effects) {
    const report = reportsById.get(row.reportId)!;
    report.accessEffects = report.accessEffects ? report.accessEffects + ',' + row.effect : row.effect;
  }
}

export function reportDetails(report: Report, userId?: string): ReportDetails {
  return reportList([report], userId)[0];
}

export function insertUser(user: User) {
  db.prepare(`INSERT INTO users (id, name, email, role, passwordHash, salt, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(user.id, user.name, user.email, user.role, user.passwordHash, user.salt, user.createdAt);
}

export function insertReport(report: Report) {
  db.prepare(`INSERT INTO reports (id, code, title, description, titleBs, descriptionBs, category, status,
    neighborhood, lat, lng, photo, photoStatus, afterPhoto, createdAt, fixedAt, requestId, authorId)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(report.id, report.code, report.title, report.description, report.titleBs, report.descriptionBs,
      report.category, report.status, report.neighborhood, report.lat, report.lng, report.photo,
      report.photoStatus, report.afterPhoto, report.createdAt, report.fixedAt, report.requestId, report.authorId);
}

export function insertStatusChange(change: Omit<StatusChange, 'id'>) {
  db.prepare(`INSERT INTO statusChanges (reportId, status, at, note, noteBs, byId, byName, byRole)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(change.reportId, change.status, change.at, change.note, change.noteBs,
      change.byId, change.byName, change.byRole);
}

export function addUser(user: User) {
  // Each email may belong to only one account.
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(user.email)) return false;
  insertUser(user);
  return true;
}

function trackingCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'CF-';
  for (let i = 0; i < 6; i++) code += alphabet[randomInt(alphabet.length)];
  return code;
}

export function addReport(fields: NewReport) {
  const { authorId, requestId } = fields;
  // A retry can recover its tracking code even when the quota is full.
  if (requestId !== undefined) {
    const existing = db.prepare('SELECT * FROM reports WHERE authorId = ? AND requestId = ?')
      .get(authorId, requestId) as Report | undefined;
    if (existing) return { report: reportDetails(existing, authorId), duplicate: true };
  }

  // At most 10 reports in a rolling hour. ISO dates sort correctly as text.
  const createdAt = new Date().toISOString();
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = countRows('SELECT COUNT(*) AS count FROM reports WHERE authorId = ? AND createdAt > ?',
    authorId, cutoff);
  if (recent >= 10) return { limited: true };

  let code = trackingCode();
  while (findReport(code)) code = trackingCode();
  const report: Report = {
    id: randomUUID(), code, title: fields.title, description: fields.description,
    titleBs: null, descriptionBs: null, category: fields.category, status: 'open',
    neighborhood: fields.neighborhood, lat: fields.lat, lng: fields.lng,
    photo: fields.photo, photoStatus: fields.photo ? 'pending' : null, afterPhoto: null,
    createdAt, fixedAt: null, requestId: requestId ?? null, authorId,
  };
  insertReport(report);
  if (fields.affectedGroups || fields.accessEffects || fields.severity) {
    db.prepare('INSERT INTO reportImpact (reportId, severity) VALUES (?, ?)').run(report.id, fields.severity ?? '');
    for (const group of (fields.affectedGroups ?? '').split(',').filter(Boolean)) {
      db.prepare('INSERT INTO reportAffectedGroups (reportId, groupName) VALUES (?, ?)').run(report.id, group);
    }
    for (const effect of (fields.accessEffects ?? '').split(',').filter(Boolean)) {
      db.prepare('INSERT INTO reportAccessEffects (reportId, effect) VALUES (?, ?)').run(report.id, effect);
    }
  }
  insertStatusChange({
    reportId: report.id, status: 'open', at: createdAt, note: 'Report received',
    noteBs: null, byId: null, byName: null, byRole: null,
  });
  notifyNewReport(report);
  return { report: reportDetails(report, authorId), duplicate: false };
}

function applyStatusChange(report: Report, actor: Actor, change: Change) {
  const { status, note } = change;
  const at = new Date().toISOString();
  // Reopening resets the repair time but keeps the photo.
  const fixedAt = status === 'fixed' ? at : null;
  const afterPhoto = status === 'fixed' ? change.afterPhoto ?? null : report.afterPhoto;
  db.prepare('UPDATE reports SET status = ?, fixedAt = ?, afterPhoto = ? WHERE id = ?')
    .run(status, fixedAt, afterPhoto, report.id);
  db.prepare('DELETE FROM stillBrokenVotes WHERE reportId = ?').run(report.id);
  insertStatusChange({
    reportId: report.id, status, at, note, noteBs: null,
    byId: actor.id, byName: actor.name, byRole: actor.role,
  });
  // A new repair should receive its own rating.
  db.prepare('DELETE FROM ratings WHERE reportId = ?').run(report.id);
  const updated = { ...report, status, fixedAt, afterPhoto };
  notifyStatusChange(updated, actor, note, at);
  return reportDetails(updated, actor.id);
}

export function updateReportStatus(code: string, actor: Actor, change: Change) {
  const report = findReport(code);
  if (!report) return null;
  if (report.status === change.status) return { unchanged: true };
  const replacedPhoto = change.status === 'fixed' ? report.afterPhoto : null;
  return { report: applyStatusChange(report, actor, change), replacedPhoto };
}

export function reviewReportPhoto(code: string, action: 'approve' | 'remove', actor: Actor) {
  const report = findReport(code);
  if (!report) return null;
  if (!report.photo || report.photoStatus !== 'pending') return { notPending: true };
  if (action === 'remove') {
    db.prepare('UPDATE reports SET photo = ?, photoStatus = ? WHERE id = ?').run(null, null, report.id);
    notifyPhotoRemoval(report);
    const updated = { ...report, photo: null, photoStatus: null };
    return { report: reportDetails(updated, actor.id), removedPhoto: report.photo };
  }
  db.prepare('UPDATE reports SET photoStatus = ? WHERE id = ?').run('approved', report.id);
  const updated = { ...report, photoStatus: 'approved' };
  return { report: reportDetails(updated, actor.id), removedPhoto: null };
}

export function markStillBroken(code: string, actor: PublicUser) {
  const report = findReport(code);
  if (!report) return null;
  if (report.status !== 'fixed') return { notFixed: true };
  const votes = db.prepare('SELECT userId FROM stillBrokenVotes WHERE reportId = ?')
    .all(report.id) as { userId: string }[];
  if (!votes.some(vote => vote.userId === actor.id)) {
    // The author may always say their own problem is back.
    const author = actor.id === report.authorId;
    if (!author && isNewAccount(actor)) return { tooNew: true };
    if (author || votes.length >= 1) {
      const note = 'Reopened — residents say it is still broken';
      return { report: applyStatusChange(report, actor, { status: 'open', note }) };
    }
    db.prepare('INSERT INTO stillBrokenVotes (userId, reportId) VALUES (?, ?)').run(actor.id, report.id);
  }
  return { report: reportDetails(report, actor.id) };
}

// Removes the report. ON DELETE CASCADE removes its history, votes, rating and impact rows.
// Inbox messages keep only the tracking code, so they are deleted here. The route deletes
// the photo files afterwards.
export function deleteReport(code: string) {
  const report = findReport(code);
  if (!report) return null;
  db.prepare('DELETE FROM notifications WHERE code = ?').run(report.code);
  db.prepare('DELETE FROM reports WHERE id = ?').run(report.id);
  return { photos: [report.photo, report.afterPhoto].filter(photo => photo !== null) };
}

export function markNotificationsRead(userId: string) {
  db.prepare('UPDATE notifications SET read = 1 WHERE userId = ? AND read = 0').run(userId);
}

export function setSupport(code: string, userId: string, support: boolean) {
  const report = findReport(code);
  if (!report) return null;
  if (support && report.authorId === userId) return { forbidden: true };
  // Delete first, so clicking twice still leaves at most one row.
  db.prepare('DELETE FROM supports WHERE userId = ? AND reportId = ?').run(userId, report.id);
  if (support) db.prepare('INSERT INTO supports (userId, reportId) VALUES (?, ?)').run(userId, report.id);
  const supporters = countRows('SELECT COUNT(*) AS count FROM supports WHERE reportId = ?', report.id);
  return { supporters, supportedByMe: support };
}
