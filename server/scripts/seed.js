import { copyFile, mkdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/auth.js';
import { defaultDbFile, readJson, replaceDatabase, seedFile } from '../src/store.js';
import { defaultUploadsDir } from '../src/uploads.js';

const seedPhotosDir = fileURLToPath(new URL('../data/seed-photos/', import.meta.url));

async function copySeedPhoto(url, sourceDir, uploadsDir) {
  const name = basename(url);
  const source = join(sourceDir, name.replace(/^seed-/, ''));
  try {
    await copyFile(source, join(uploadsDir, name));
    return url;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.warn(`Missing demo photo ${source}. Seeding without it.`);
    return null;
  }
}

export async function seedDatabase(dbFile, uploadsDir = defaultUploadsDir, sourceDir = seedPhotosDir) {
  const { users, reports, notifications } = await readJson(seedFile);
  await mkdir(uploadsDir, { recursive: true });

  // Keep the newest report an hour old without changing any repair durations.
  const newest = Math.max(...reports.map(report => Date.parse(report.createdAt)));
  const offset = Date.now() - 60 * 60 * 1000 - newest;
  const shift = date => new Date(Date.parse(date) + offset).toISOString();

  for (const user of users) {
    // The staff password in seed.json is public (README). A real installation sets its own.
    if (user.role === 'admin' && process.env.CITYFIX_ADMIN_PASSWORD) {
      user.password = process.env.CITYFIX_ADMIN_PASSWORD;
    }
    const { passwordHash, salt } = await hashPassword(user.password);
    delete user.password;
    user.passwordHash = passwordHash;
    user.salt = salt;
    user.createdAt = shift(user.createdAt);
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

  await replaceDatabase(dbFile, { users, reports, notifications });
}

// Tests import the same seeder with their own temporary database.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await import('dotenv/config');
  await seedDatabase(defaultDbFile);
  console.log('Seeded CityFix with 3 users and 16 reports.');
}
