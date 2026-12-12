import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { seedDatabase } from '../scripts/seed.ts';
import { snapshot } from './database.ts';

async function seedHandrail(t: TestContext, sourceDir?: string) {
  const dir = await mkdtemp(join(tmpdir(), 'cityfix-seed-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const uploadsDir = join(dir, 'uploads');
  await seedDatabase(uploadsDir, sourceDir);
  const { reports } = await snapshot();
  return { report: reports.find(item => item.code === 'CF-3CYQ9B')!, uploadsDir };
}

test('seeding copies the approved handrail photo and the repair photo into uploads', async t => {
  let before, after;
  try {
    before = await readFile(new URL('../data/seed-photos/handrail-before.jpg', import.meta.url));
    after = await readFile(new URL('../data/seed-photos/handrail-after.jpg', import.meta.url));
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
    return t.skip(`Missing demo photo: ${error.message}`);
  }

  const { report, uploadsDir } = await seedHandrail(t);
  assert.equal(report.photo, '/uploads/seed-handrail-before.jpg');
  assert.equal(report.photoStatus, 'approved');
  assert.equal(report.afterPhoto, '/uploads/seed-handrail-after.jpg');
  assert.deepEqual(await readFile(join(uploadsDir, 'seed-handrail-before.jpg')), before);
  assert.deepEqual(await readFile(join(uploadsDir, 'seed-handrail-after.jpg')), after);
});

test('missing demo photos warn and leave no broken links or approval status', async t => {
  const emptyDir = await mkdtemp(join(tmpdir(), 'cityfix-empty-'));
  t.after(() => rm(emptyDir, { recursive: true, force: true }));
  const warn = t.mock.method(console, 'warn', () => {});
  const { report } = await seedHandrail(t, emptyDir);
  assert.equal(report.photo, null);
  assert.equal(report.photoStatus, undefined);
  assert.equal(report.afterPhoto, null);
  assert.equal(warn.mock.callCount(), 2);
});
