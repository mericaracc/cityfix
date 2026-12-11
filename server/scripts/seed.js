import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/auth.js';
import { defaultDbFile, readJson, replaceDatabase, seedFile } from '../src/store.js';

export async function seedDatabase(dbFile) {
  const { users, reports, notifications } = await readJson(seedFile);

  // Keep the newest report an hour old without changing any repair durations.
  const newest = Math.max(...reports.map(report => Date.parse(report.createdAt)));
  const offset = Date.now() - 60 * 60 * 1000 - newest;
  const shift = date => new Date(Date.parse(date) + offset).toISOString();

  for (const user of users) {
    const { passwordHash, salt } = await hashPassword(user.password);
    delete user.password;
    user.passwordHash = passwordHash;
    user.salt = salt;
    user.createdAt = shift(user.createdAt);
  }

  for (const report of reports) {
    report.createdAt = shift(report.createdAt);
    if (report.fixedAt) report.fixedAt = shift(report.fixedAt);
    for (const entry of report.history) entry.at = shift(entry.at);
  }

  for (const notification of notifications) notification.at = shift(notification.at);

  await replaceDatabase(dbFile, { users, reports, notifications });
}

// Tests import the same seeder with their own temporary database.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await seedDatabase(defaultDbFile);
  console.log('Seeded CityFix with 3 users and 16 reports.');
}
