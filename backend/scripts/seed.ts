import 'dotenv/config';
import { addDemoEvents } from './demoEvents.ts';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/auth/session.ts';
import { db } from '../src/database/connection.ts';
import { insertNotification } from '../src/notifications/inbox.ts';
import { insertReport, insertStatusChange, insertUser } from '../src/database/store.ts';
import type { PublicUser, Snapshot, StoredUser } from '../src/types.ts';
import { defaultUploadsDir } from '../src/uploads/photoStorage.ts';

const seedPhotosDir = fileURLToPath(new URL('../data/seed-photos/', import.meta.url));
type Seed = Omit<Snapshot, 'users'> & { users: (PublicUser & { password: string })[] };

export async function readSeed(): Promise<Seed> {
  const file = new URL('../data/seed.json', import.meta.url);
  return JSON.parse(await readFile(file, 'utf8'));
}

async function copySeedPhoto(url: string, sourceDir: string, uploadsDir: string) {
  const name = basename(url);
  const source = join(sourceDir, name.replace(/^seed-/, ''));
  try {
    await copyFile(source, join(uploadsDir, name));
    return url;
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
    console.warn(`Missing demo photo ${source}. Seeding without it.`);
    return null;
  }
}

export async function seedDatabase(uploadsDir = defaultUploadsDir, sourceDir = seedPhotosDir) {
  const seed = await readSeed();
  const { reports, notifications } = seed;
  await mkdir(uploadsDir, { recursive: true });

  // Keep the newest report an hour old without changing any repair durations.
  const newest = Math.max(...reports.map(report => Date.parse(report.createdAt)));
  const offset = Date.now() - 60 * 60 * 1000 - newest;
  const shift = (date: string) => new Date(Date.parse(date) + offset).toISOString();

  const users: StoredUser[] = [];
  for (const { password, ...user } of seed.users) {
    const staffPassword = user.role === 'admin' && process.env.CITYFIX_ADMIN_PASSWORD;
    const hash = await hashPassword(staffPassword || password);
    users.push({ ...user, ...hash, createdAt: shift(user.createdAt) });
  }

  // Each placeholder needs a user for the foreign key, but cannot sign in.
  const supporters = new Set(reports.flatMap(report => report.supporterIds));
  for (const id of supporters) {
    if (!id.startsWith('seed-')) continue;
    users.push({
      id, name: 'Sarajevo resident ' + id.slice(5), email: id + '@cityfix.invalid',
      role: 'resident', passwordHash: '!', salt: '', createdAt: users[0].createdAt,
    });
  }

  for (const report of reports) {
    if (report.photo) {
      report.photo = await copySeedPhoto(report.photo, sourceDir, uploadsDir);
      if (!report.photo) delete report.photoStatus;
    }
    if (report.afterPhoto) report.afterPhoto = await copySeedPhoto(report.afterPhoto, sourceDir, uploadsDir);

    report.createdAt = shift(report.createdAt);
    if (report.fixedAt) report.fixedAt = shift(report.fixedAt);
    for (const entry of report.history) entry.at = shift(entry.at);
  }
  for (const notification of notifications) notification.at = shift(notification.at);
  replaceDatabase({ users, reports, notifications });
  addDemoEvents();
  return reports;
}

// Load the entire fixture at once so a failed import cannot leave half a demo.
export function replaceDatabase(data: Snapshot) {
  db.transaction(loadSnapshot)(data);
}

function loadSnapshot(data: Snapshot) {
  db.exec('DELETE FROM meetingPoints; DELETE FROM volunteers; DELETE FROM activities; DELETE FROM observations; DELETE FROM facilities WHERE sample = 0');
  db.exec('DELETE FROM follows');
  db.exec('DELETE FROM ratings');
  db.exec('DELETE FROM notifications');
  db.exec('DELETE FROM stillBrokenVotes');
  db.exec('DELETE FROM supports');
  db.exec('DELETE FROM statusChanges');
  db.exec('DELETE FROM reports');
  db.exec('DELETE FROM users');

  for (const user of data.users) insertUser(user);
  for (const { translations, history, supporterIds, stillBrokenIds, ...report } of data.reports) {
    const reportId = report.id;
    insertReport({
      ...report,
      titleBs: translations?.bs.title ?? null,
      descriptionBs: translations?.bs.description ?? null,
      photoStatus: report.photoStatus ?? null,
      fixedAt: report.fixedAt ?? null,
      requestId: report.requestId ?? null,
    });
    for (const { status, at, note, translations, by } of history) {
      insertStatusChange({
        reportId, status, at, note, noteBs: translations?.bs.note ?? null,
        byId: by?.id ?? null, byName: by?.name ?? null, byRole: by?.role ?? null,
      });
    }
    for (const userId of supporterIds) {
      db.prepare('INSERT INTO supports (userId, reportId) VALUES (?, ?)').run(userId, reportId);
    }
    for (const userId of stillBrokenIds ?? []) {
      db.prepare('INSERT INTO stillBrokenVotes (userId, reportId) VALUES (?, ?)').run(userId, reportId);
    }
  }
  for (const { translations, ...item } of data.notifications) {
    insertNotification({
      ...item, read: item.read ? 1 : 0,
      titleBs: translations?.bs.title ?? null, noteBs: translations?.bs.note ?? null,
    });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await seedDatabase();
  console.log('Seeded CityFix with 3 demo accounts, 51 supporters and 16 reports.');
}
