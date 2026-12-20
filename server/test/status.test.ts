import assert from 'node:assert/strict';
import { test } from 'node:test';
import { admin, cookie, resetDatabase, get, login, patchReport, seeded } from './helpers.ts';

test('public city status counts seeded reports and ranks unfinished problems by support', async () => {
  const { body } = await get('/status').expect(200);
  assert.deepEqual(body.totals, { reports: 16, open: 7, inProgress: 4, fixed: 5 });
  assert.equal(body.fixedLast30Days, 2);
  assert.equal(body.avgDaysToFix, 6);
  assert.deepEqual(body.byCategory, [
    { category: 'roads', open: 2, inProgress: 1, fixed: 1 },
    { category: 'garbage', open: 2, inProgress: 1, fixed: 1 },
    { category: 'streetlights', open: 1, inProgress: 1, fixed: 2 },
    { category: 'accessibility', open: 2, inProgress: 1, fixed: 1 },
    { category: 'icy_roads', open: 0, inProgress: 0, fixed: 0 },
   ]);
  assert.deepEqual(body.byNeighborhood, [
    { name: 'Baščaršija', open: 1, inProgress: 0, fixed: 1, avgDaysToFix: 9 },
    { name: 'Marijin Dvor', open: 1, inProgress: 0, fixed: 0, avgDaysToFix: null },
    { name: 'Grbavica', open: 0, inProgress: 1, fixed: 1, avgDaysToFix: 2 },
    { name: 'Centar', open: 1, inProgress: 0, fixed: 1, avgDaysToFix: 4 },
    { name: 'Novo Sarajevo', open: 0, inProgress: 1, fixed: 0, avgDaysToFix: null },
    { name: 'Skenderija', open: 1, inProgress: 0, fixed: 1, avgDaysToFix: 8 },
    { name: 'Koševo', open: 0, inProgress: 1, fixed: 0, avgDaysToFix: null },
    { name: 'Ciglane', open: 0, inProgress: 1, fixed: 0, avgDaysToFix: null },
    { name: 'Hrasno', open: 1, inProgress: 0, fixed: 1, avgDaysToFix: 7 },
    { name: 'Alipašino Polje', open: 2, inProgress: 0, fixed: 0, avgDaysToFix: null },
  ]);
  assert.deepEqual(body.topOpen.map((report: { supporters: number }) => report.supporters), [42, 36, 31, 28, 23]);
  const tracking = await get('/reports/CF-K3SZ62').expect(200);
  assert.deepEqual(body.topOpen[0], tracking.body.report);
});

test('city status reflects a new fix, including the average, recent count and top five', async t => {
  const popular = seeded.reports.find(report => report.code === 'CF-K3SZ62')!;
  // Eight days brings the total to 38 days across six repairs.
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(popular.createdAt) + 8 * 86400000 });
  const session = cookie(await login(admin));
  await patchReport(session, popular.code, { status: 'fixed', note: 'Repaired' }).expect(200);
  const { body } = await get('/status', session).expect(200);
  assert.deepEqual(body.totals, { reports: 16, open: 7, inProgress: 3, fixed: 6 });
  assert.equal(body.fixedLast30Days, 3);
  assert.equal(body.avgDaysToFix, 6.3);
  assert.deepEqual(body.byNeighborhood.find((row: { name: string }) => row.name === 'Ciglane'), {
    name: 'Ciglane', open: 0, inProgress: 0, fixed: 1, avgDaysToFix: 8,
  });
  assert.deepEqual(body.byCategory.find((row: { category: string }) => row.category === 'accessibility'), {
    category: 'accessibility', open: 2, inProgress: 0, fixed: 2,
  });
  assert.deepEqual(body.topOpen.map((report: { supporters: number }) => report.supporters), [36, 31, 28, 23, 19]);
  assert.equal(body.topOpen[0].supportedByMe, false);
});

test('city status returns null averages without repairs and lists only neighborhoods with reports', async () => {
  await resetDatabase({ ...seeded, reports: [seeded.reports[0]] });
  const { body } = await get('/status').expect(200);
  assert.equal(body.avgDaysToFix, null);
  assert.equal(body.fixedLast30Days, 0);
  assert.deepEqual(body.byNeighborhood, [
    { name: 'Marijin Dvor', open: 1, inProgress: 0, fixed: 0, avgDaysToFix: null },
  ]);
  assert.equal(body.byCategory.length, 5);
  assert.equal(body.topOpen.length, 1);
});
