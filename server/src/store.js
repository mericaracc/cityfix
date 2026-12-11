import { randomInt } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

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

export function addReport(file, report) {
  return enqueue(async () => {
    const data = await readJson(file);
    // Check for collisions against the latest saved reports inside the queue.
    let code = trackingCode();
    while (data.reports.some(item => item.code === code)) code = trackingCode();
    const created = { ...report, code };
    data.reports.unshift(created);
    await save(file, data);
    return created;
  });
}

export function updateReportStatus(file, code, status, note, afterPhoto) {
  return enqueue(async () => {
    const data = await readJson(file);
    const report = data.reports.find(item => item.code === code);
    if (!report) return { report: null };
    // Check inside the queue so two admins cannot append the same change twice.
    if (report.status === status) return { unchanged: true };

    const at = new Date().toISOString();
    report.status = status;
    report.history.push({ status, at, note });
    if (status === 'fixed') {
      report.fixedAt = at;
      if (afterPhoto) report.afterPhoto = afterPhoto;
    } else {
      // Reopening resets the repair time but keeps the photo.
      delete report.fixedAt;
    }
    await save(file, data);
    return { report };
  });
}

export function setSupport(file, code, userId, support) {
  return enqueue(async () => {
    const data = await readJson(file);
    const report = data.reports.find(item => item.code === code);
    if (!report) return { report: null };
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
