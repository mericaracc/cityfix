import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/auth.ts';
import { prisma } from '../src/db.ts';
import type { Prisma } from '../src/generated/prisma/client.ts';
import type { PublicUser, Snapshot, StoredUser } from '../src/types.ts';
import { defaultUploadsDir } from '../src/uploads.ts';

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
  await replaceDatabase({ users, reports, notifications });
  return reports;
}

export async function replaceDatabase(data: Snapshot) {
  const reports: Prisma.ReportCreateManyInput[] = [];
  const changes: Prisma.StatusChangeCreateManyInput[] = [];
  const supports: Prisma.SupportCreateManyInput[] = [];
  const votes: Prisma.StillBrokenVoteCreateManyInput[] = [];

  for (const { translations, history, supporterIds, stillBrokenIds, ...report } of data.reports) {
    const reportId = report.id;
    reports.push({
      ...report, titleBs: translations?.bs.title, descriptionBs: translations?.bs.description,
    });
    for (const { status, at, note, translations, by } of history) {
      changes.push({
        reportId, status, at, note, noteBs: translations?.bs.note,
        byId: by?.id, byName: by?.name, byRole: by?.role,
      });
    }
    for (const userId of supporterIds) supports.push({ userId, reportId });
    for (const userId of stillBrokenIds ?? []) votes.push({ userId, reportId });
  }
  const notifications = data.notifications.map(({ translations, ...item }) => ({
    ...item, titleBs: translations?.bs.title, noteBs: translations?.bs.note,
  }));

  // Delete children first and insert parents first. A failed seed rolls back together.
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.stillBrokenVote.deleteMany(),
    prisma.support.deleteMany(),
    prisma.statusChange.deleteMany(),
    prisma.report.deleteMany(),
    prisma.user.deleteMany(),
    prisma.user.createMany({ data: data.users }),
    prisma.report.createMany({ data: reports }),
    prisma.statusChange.createMany({ data: changes }),
    prisma.support.createMany({ data: supports }),
    prisma.stillBrokenVote.createMany({ data: votes }),
    prisma.notification.createMany({ data: notifications }),
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await seedDatabase();
    console.log('Seeded CityFix with 3 demo accounts, 51 supporters and 16 reports.');
  } finally {
    await prisma.$disconnect();
  }
}
