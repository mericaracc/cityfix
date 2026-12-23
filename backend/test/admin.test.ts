import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { test } from 'node:test';
import {
  admin, cookie, resetDatabase, snapshot, get, jpeg, login, otherResident, patchReport, removeReport, repairForm,
  apiRequest, postAuth, reportForm, resident, seeded, stillBroken, supportReport, uploadsDir,
} from './helpers.ts';

test('all admin endpoints reject guests, residents and signed-out admins before handling data', async () => {
  const report = '/admin/reports/' + seeded.reports[0].code;
  const endpoints = [
    ['get', '/admin/summary'],
    ['get', '/admin/reports'],
    ['post', '/admin/alert'],
    ['patch', report],
    ['patch', report + '/photo'],
    ['delete', report],
  ] as const;
  const residentSession = cookie(await login(resident));
  const expiredSession = cookie(await login(admin));
  await postAuth('logout', undefined, expiredSession).expect(204);
  const before = snapshot();
  for (const [method, path] of endpoints) {
    await apiRequest(method, path).expect(401);
    await apiRequest(method, path, residentSession).expect(403);
    await apiRequest(method, path, expiredSession).expect(401);
  }
  assert.deepEqual(snapshot(), before);
});

test('admin summary returns counts for every category, status and role', async () => {
  const session = cookie(await login(admin));
  await get('/admin/summary', session).expect(200, {
    counts: {
      byStatus: { open: 7, in_progress: 4, fixed: 5 },
      byCategory: { roads: 4, garbage: 4, streetlights: 4, accessibility: 4, icy_roads: 0 },
    },
    photosToReview: 0,
    users: { residents: 53, admins: 1 },
  });
});

test('icy road reports appear in public filters and the admin summary', async () => {
  const author = cookie(await login(resident));
  const { body: { report } } = await reportForm(author, { category: 'icy_roads' }).expect(201);
  const { body } = await get('/reports?category=icy_roads').expect(200);
  assert.deepEqual(body.reports.map((item: { code: string }) => item.code), [report.code]);
  const session = cookie(await login(admin));
  const summary = await get('/admin/summary', session).expect(200);
  assert.equal(summary.body.counts.byCategory.icy_roads, 1);
});

test('only admins can list the queue or change a status', async () => {
  const { code } = seeded.reports[0];
  const change = { status: 'in_progress', note: 'Crew assigned' };
  const signedOut = { error: 'Please sign in' };
  await get('/admin/reports').expect(401, signedOut);
  await patchReport(null, code, change).expect(401, signedOut);

  const session = cookie(await login(resident));
  const forbidden = { error: 'Administrator access required' };
  await get('/admin/reports', session).expect(403, forbidden);
  await patchReport(session, code, change).expect(403, forbidden);
  assert.deepEqual(snapshot().reports, seeded.reports);
});

test('admin queue groups public reports by status, then most support, then oldest', async () => {
  const session = cookie(await login(admin));
  const [newer, working, older, popular] = seeded.reports;
  const fixed = seeded.reports.find(report => report.status === 'fixed')!;
  // Give two open reports equal support and insert the newer one first.
  const tied = { ...older, supporterIds: newer.supporterIds };
  const reports = [fixed, newer, working, tied, popular];
  await resetDatabase({ ...seeded, reports });

  const { body } = await get('/admin/reports', session).expect(200);
  assert.deepEqual(body.reports.map((report: { code: string }) => report.code), [
    popular.code, tied.code, newer.code, working.code, fixed.code,
  ]);
  const tracking = await get('/reports/' + popular.code, session).expect(200);
  assert.deepEqual(body.reports[0], tracking.body.report);
});

test('admin queue filters by status, category or both', async () => {
  const session = cookie(await login(admin));
  for (const query of [{ status: 'open' }, { category: 'roads' }, { status: 'open', category: 'roads' }]) {
    const { body } = await get('/admin/reports', session).query(query).expect(200);
    const expected = seeded.reports.filter(report =>
      (!query.status || report.status === query.status) &&
      (!query.category || report.category === query.category)
    );
    assert.deepEqual(body.reports.map((report: { code: string }) => report.code).sort(), expected.map(report => report.code).sort());
  }
});

test('admin queue rejects unknown, empty and repeated filters', async () => {
  const session = cookie(await login(admin));
  for (const status of ['closed', '', ['open', 'fixed']]) {
    await get('/admin/reports', session).query({ status }).expect(400, { error: 'Invalid status' });
  }
  for (const category of ['other', '', ['roads', 'garbage']]) {
    await get('/admin/reports', session).query({ category }).expect(400, { error: 'Invalid category' });
  }
});

test('fixing and reopening update tracking history, repair dates and average repair time', async t => {
  const original = seeded.reports[0];
  const { code } = original;
  // The five seeded repairs took 30 days in total. A 12-day repair brings the average to 7.
  const now = Date.parse(original.createdAt) + 12 * 86400000;
  t.mock.timers.enable({ apis: ['Date'], now });
  const session = cookie(await login(admin));
  const at = new Date(now).toISOString();
  const fixed = await patchReport(session, code.toLowerCase(), {
    status: 'fixed', note: '  Repaired  ', at: 'ignored', staff: admin.name,
  }).expect(200);
  // Staff see who made each change; the public tracking page does not.
  const by = { name: admin.name, role: 'admin' };
  const history = [...original.history, { status: 'fixed', at, note: 'Repaired', by }];
  assert.equal(fixed.body.report.code, code);
  assert.equal(fixed.body.report.status, 'fixed');
  assert.deepEqual(fixed.body.report.history, history);
  assert.equal(snapshot().reports[0].fixedAt, at);
  const tracking = await get('/reports/' + code).expect(200);
  assert.equal(tracking.body.report.status, 'fixed');
  assert.deepEqual(tracking.body.report.history, history.map(({ status, at, note }) => ({ status, at, note })));
  assert.equal((await get('/reports').expect(200)).body.stats.avgDaysToFix, 7);

  t.mock.timers.tick(1000);
  const note = 'Reopened for another look';
  const reopened = await patchReport(session, code, { status: 'open', note }).expect(200);
  history.push({ status: 'open', at: new Date().toISOString(), note, by });
  assert.deepEqual(reopened.body.report.history, history);
  // The database keeps the staff id too, so a name change cannot hide who did it.
  const stored = history.map(entry => entry.by ? { ...entry, by: { id: admin.id, ...by } } : entry);
  assert.deepEqual(snapshot().reports[0], { ...original, history: stored });
  assert.equal((await get('/reports').expect(200)).body.stats.avgDaysToFix, 6);
});

test('same status and unknown tracking code leave reports unchanged', async () => {
  const session = cookie(await login(admin));
  const { code, status } = seeded.reports[0];
  const change = { status, note: 'Reopened for another look' };
  await patchReport(session, code, change).expect(400, { error: 'Report already has this status' });
  await patchReport(session, 'CF-000000', change).expect(404, { error: 'No report with this tracking code' });
  assert.deepEqual(snapshot().reports, seeded.reports);
});

test('status changes reject invalid statuses and missing, blank or out-of-range notes', async () => {
  const session = cookie(await login(admin));
  const { code } = seeded.reports[0];
  for (const status of ['closed', undefined, ['fixed']]) {
    await patchReport(session, code, { status, note: 'Repaired' }).expect(400, { error: 'Invalid status' });
  }
  for (const note of ['  ab  ', 'a'.repeat(201), '  \n\t ', undefined, 123]) {
    await patchReport(session, code, { status: 'fixed', note }).expect(400, {
      error: 'Add a short note for the citizen (3–200 characters)',
    });
  }
  assert.deepEqual(snapshot().reports, seeded.reports);
});

test('status notes accept 3 and 200 characters after trimming', async () => {
  const session = cookie(await login(admin));
  const { code } = seeded.reports[0];
  for (const [status, note] of [['in_progress', 'Due'], ['fixed', 'a'.repeat(200)]]) {
    const { body } = await patchReport(session, code, { status, note: ' ' + note + ' ' }).expect(200);
    assert.equal(body.report.history.at(-1)!.note, note);
  }
});

test('simultaneous requests for the same status append only one history entry', async () => {
  const session = cookie(await login(admin));
  const { code, history } = seeded.reports[0];
  const change = { status: 'in_progress', note: 'Crew assigned' };
  const results = await Promise.all([
    patchReport(session, code, change),
    patchReport(session, code, change),
  ]);
  assert.deepEqual(results.map(res => res.status).sort(), [200, 400]);
  const { reports } = snapshot();
  assert.equal(reports[0].status, 'in_progress');
  assert.equal(reports[0].history.length, history.length + 1);
});

test('only staff can delete a report', async () => {
  const code = seeded.reports[0].code;
  await removeReport(null, code).expect(401);
  await removeReport(cookie(await login(resident)), code).expect(403);
  assert.deepEqual(snapshot(), seeded);
});

test('deleting an unknown report returns 404', async () => {
  await removeReport(cookie(await login(admin)), 'CF-NONE00').expect(404, { error: 'No report with this tracking code' });
});

test('staff delete a report with its support, votes, history, notifications and photos', async () => {
  const author = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(author).attach('photo', jpeg, 'pothole.jpg').expect(201);
  await supportReport(cookie(await login(otherResident)), report.code).expect(200);
  await repairForm(staff, report.code).expect(200);
  await stillBroken(author, report.code).expect(200);
  assert.equal((await readdir(uploadsDir)).length, 2);

  await removeReport(staff, report.code.toLowerCase()).expect(204);
  await get('/reports/' + report.code).expect(404);
  await removeReport(staff, report.code).expect(404);
  assert.deepEqual(await readdir(uploadsDir), []);
  // Every row the report had in the other tables is gone too.
  assert.deepEqual(snapshot(), seeded);
});
