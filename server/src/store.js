import { randomInt, randomUUID } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { notifyPhotoRemoval, notifyStatusChange } from './notifications.js';
import { isNewAccount } from './auth.js';

export const defaultDbFile = fileURLToPath(new URL('../data/db.json', import.meta.url));
export const seedFile = fileURLToPath(new URL('../data/seed.json', import.meta.url));

export async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

let writes = Promise.resolve();

function enqueue(task) {
  const result = writes.then(task);
  // The caller still sees the error, but later writes can proceed.
  writes = result.catch(() => {});
  return result;
}

async function save(file, data) {
  // Readers should only see complete versions of the database.
  if (file instanceof URL) file = fileURLToPath(file);
  const temporary = file + '.tmp';
  await writeFile(temporary, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  await rename(temporary, file);
}

export function replaceDatabase(file, data) {
  return enqueue(() => save(file, data));
}

export function addUser(file, user) {
  // Check uniqueness inside the queue so simultaneous registrations cannot race.
  return enqueue(async () => {
    const data = await readJson(file);
    if (data.users.some(existing => existing.email === user.email)) return false;
    data.users.push(user);
    await save(file, data);
    return true;
  });
}

function trackingCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'CF-';
  for (let i = 0; i < 6; i++) code += alphabet[randomInt(alphabet.length)];
  return code;
}

export function addReport(file, fields) {
  return enqueue(async () => {
    const data = await readJson(file);
    const own = data.reports.filter(item => item.authorId === fields.authorId);
    // A retry can recover its tracking code even when the quota is full.
    if (fields.requestId !== undefined) {
      const existing = own.find(item => item.requestId === fields.requestId);
      if (existing) return { report: existing, duplicate: true };
    }

    // Count and insert in one queued write so only one request can take the last slot.
    const now = Date.now();
    const cutoff = now - 60 * 60 * 1000;
    if (own.filter(item => Date.parse(item.createdAt) > cutoff).length >= 10) {
      return { limited: true };
    }

    // Check for collisions against the latest saved reports inside the queue.
    let code = trackingCode();
    while (data.reports.some(item => item.code === code)) code = trackingCode();
    const createdAt = new Date(now).toISOString();
    const report = {
      ...fields, id: randomUUID(), code, createdAt,
      status: 'open',
      afterPhoto: null,
      supporterIds: [],
      stillBrokenIds: [],
      history: [{ status: 'open', at: createdAt, note: 'Report received' }],
    };
    if (report.photo) report.photoStatus = 'pending';
    data.reports.unshift(report);
    await save(file, data);
    return { report };
  });
}

function applyStatusChange(data, report, actor, { status, note, afterPhoto }) {
  const at = new Date().toISOString();
  report.status = status;
  // Who made the change; only staff see it (publicReport).
  report.history.push({ status, at, note, by: { id: actor.id, name: actor.name, role: actor.role } });
  report.stillBrokenIds = [];
  if (status === 'fixed') {
    report.fixedAt = at;
    if (afterPhoto) report.afterPhoto = afterPhoto;
  } else {
    // Reopening resets the repair time but keeps the photo.
    delete report.fixedAt;
  }
  notifyStatusChange(data, report, actor);
}

function withReport(file, code, change) {
  return enqueue(async () => {
    const data = await readJson(file);
    const report = data.reports.find(item => item.code === code);
    if (!report) return { report: null };
    return change(data, report);
  });
}

export function updateReportStatus(file, code, actor, change) {
  return withReport(file, code, async (data, report) => {
    // Check inside the queue so two admins cannot append the same change twice.
    if (report.status === change.status) return { unchanged: true };
    // Remember the old after photo so the route can delete it once the new one is saved.
    const replacedPhoto = change.afterPhoto && report.afterPhoto ? report.afterPhoto : null;
    applyStatusChange(data, report, actor, change);
    await save(file, data);
    return { report, replacedPhoto };
  });
}

export function reviewReportPhoto(file, code, action) {
  return withReport(file, code, async (data, report) => {
    // Only the first review can change a pending photo.
    if (!report.photo || report.photoStatus !== 'pending') return { notPending: true };
    let removedPhoto = null;
    if (action === 'remove') {
      removedPhoto = report.photo;
      report.photo = null;
      delete report.photoStatus;
      notifyPhotoRemoval(data, report);
    } else {
      report.photoStatus = 'approved';
    }
    await save(file, data);
    return { report, removedPhoto };
  });
}

export function markStillBroken(file, code, actor) {
  return withReport(file, code, async (data, report) => {
    if (report.status !== 'fixed') return { notFixed: true };

    // Older reports have no votes yet.
    report.stillBrokenIds ??= [];
    if (report.stillBrokenIds.includes(actor.id)) return { report };
    // The author may always say their own problem is back; others need a settled account.
    if (actor.id !== report.authorId && isNewAccount(actor)) return { tooNew: true };
    report.stillBrokenIds.push(actor.id);
    if (actor.id === report.authorId || report.stillBrokenIds.length >= 2) {
      applyStatusChange(data, report, actor, {
        status: 'open', note: 'Reopened — residents say it is still broken',
      });
    }
    await save(file, data);
    return { report };
  });
}

export function markNotificationsRead(file, userId) {
  return enqueue(async () => {
    const data = await readJson(file);
    const unread = (data.notifications ?? []).filter(item => item.userId === userId && !item.read);
    if (!unread.length) return;
    for (const item of unread) item.read = true;
    await save(file, data);
  });
}

export function setSupport(file, code, userId, support) {
  return withReport(file, code, async (data, report) => {
    if (support && report.authorId === userId) return { forbidden: true };

    // Repeating a request leaves the count unchanged, even for parallel clicks.
    const ids = report.supporterIds;
    if (ids.includes(userId) === support) return { report };
    if (support) ids.push(userId);
    else ids.splice(ids.indexOf(userId), 1);
    await save(file, data);
    return { report };
  });
}
