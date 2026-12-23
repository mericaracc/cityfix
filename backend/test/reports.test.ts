import assert from 'node:assert/strict';
import type { StoredReport } from '../src/types.ts';
import { readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { neighborhoods, nearestNeighborhood } from '../src/reports/neighborhoods.ts';
import { meaningfulTextError, reportError } from '../src/validation/validation.ts';
import {
  admin, cookie, createReport, resetDatabase, snapshot, englishHistory, get, jpeg, login, otherResident, problem,
  reportForm, resident, restartApp, seeded, supportReport, uploadsDir,
} from './helpers.ts';

test('reports return the public fields, newest first, with repair statistics', async () => {
  // The insertion order must not dictate the response order.
  await resetDatabase({ ...seeded, reports: seeded.reports.toReversed() });
  const { body } = await get('/reports').expect(200);
  assert.equal(body.reports.length, 16);
  assert.deepEqual(body.stats, { total: 16, fixed: 5, open: 7, inProgress: 4, avgDaysToFix: 6 });
  const fields = [
    'id', 'code', 'title', 'description', 'category', 'status', 'neighborhood',
    'lat', 'lng', 'supporters', 'stillBroken', 'createdAt', 'history', 'photo', 'afterPhoto',
  ];
  let previous = Infinity;
  for (const report of body.reports) {
    assert.deepEqual(Object.keys(report).sort(), fields.sort());
    assert.ok(Date.parse(report.createdAt) <= previous);
    previous = Date.parse(report.createdAt);
  }
});

test('statistics ignore missing repair dates and stay numeric when none are available', async () => {
  const reports: StoredReport[] = [{ ...seeded.reports[0], status: 'fixed' }];
  await resetDatabase({ ...seeded, reports });
  const { body } = await get('/reports').expect(200);
  assert.deepEqual(body.stats, { total: 1, fixed: 1, open: 0, inProgress: 0, avgDaysToFix: 0 });
});

test('category filter applies to both reports and statistics', async () => {
  const { body } = await get('/reports?category=streetlights').expect(200);
  assert.equal(body.reports.length, 4);
  assert.ok(body.reports.every((report: { category: string }) => report.category === 'streetlights'));
  assert.deepEqual(body.stats, { total: 4, fixed: 2, open: 1, inProgress: 1, avgDaysToFix: 6.5 });
});

test('invalid, empty and repeated categories are rejected', async () => {
  await get('/reports?category=other').expect(400);
  await get('/reports?category=').expect(400);
  await get('/reports?category=roads&category=garbage').expect(400);
});

test('seed preserves demo counts and shifts the entire timeline with each report', () => {
  const counts = [12, 23, 17, 31, 42, 19, 14, 28, 36, 11, 34, 22, 47, 8, 51, 16];
  for (const [index, report] of seeded.reports.entries()) {
    assert.ok(report.authorId === null || report.authorId === resident.id);
    assert.deepEqual(report.stillBrokenIds, []);
    assert.equal('supporters' in report, false);
    assert.deepEqual(report.supporterIds, Array.from({ length: counts[index] }, (_, i) => 'seed-' + (i + 1)));
    const { history } = report;
    assert.deepEqual(history[0], { status: 'open', at: report.createdAt, note: 'Report received' });
    assert.equal(history.at(-1)!.status, report.status);
    if (report.status === 'fixed') assert.equal(history.at(-1)!.at, report.fixedAt);
    if (report.status !== 'open') assert.ok(history.length >= 2 && history.length <= 3);
    for (let i = 1; i < history.length; i++) {
      assert.ok(history[i].note.trim());
      assert.ok(Date.parse(history[i].at) > Date.parse(history[i - 1].at));
      assert.ok(Date.parse(history[i].at) <= Date.now());
    }
  }
});

test('every neighborhood has a distinct center and nearby pins resolve to it', () => {
  const names = new Set(neighborhoods.map(center => center.name));
  assert.equal(names.size, neighborhoods.length);
  for (const report of seeded.reports) assert.ok(names.has(report.neighborhood), report.neighborhood);
  for (const { name, lat, lng } of neighborhoods) {
    assert.equal(nearestNeighborhood(lat + 0.0001, lng - 0.0001), name);
  }
  for (const { lat, lng, neighborhood } of seeded.reports) {
    assert.equal(nearestNeighborhood(lat, lng), neighborhood);
  }
});

test('creating a report trims text and sets ownership, code, location and history on the server', async () => {
  const session = cookie(await login(resident));
  const { body: { report } } = await createReport(session, {
    title: '  ' + problem.title, description: problem.description + '  ', category: ' accessibility ',
    authorId: otherResident.id, supporterIds: ['fake'], stillBrokenIds: ['fake'], neighborhood: 'Hrasno',
    code: 'custom', status: 'fixed', history: [],
    photo: '/uploads/fake.png', afterPhoto: '/uploads/fake.png',
  }).expect(201);
  assert.ok(report.id);
  assert.match(report.code, /^CF-[A-Z0-9]{6}$/);
  assert.ok(Number.isFinite(Date.parse(report.createdAt)));
  assert.deepEqual(report, {
    ...problem, id: report.id, code: report.code, createdAt: report.createdAt,
    photo: null, photoStatus: null, afterPhoto: null,
    status: 'open', neighborhood: 'Baščaršija', supporters: 0, supportedByMe: false, isMine: true,
    stillBroken: 0, stillBrokenByMe: false,
    history: [{ status: 'open', at: report.createdAt, note: 'Report received' }],
  });
  const { reports } = snapshot();
  const stored = reports.find(item => item.id === report.id)!;
  assert.equal(stored.authorId, resident.id);
  assert.equal(stored.photo, null);
  assert.equal(stored.afterPhoto, null);
  assert.deepEqual(stored.supporterIds, []);
  assert.deepEqual(stored.stillBrokenIds, []);
  assert.equal('supporters' in stored, false);
  await get('/reports/' + report.code, session).expect(200, { report });
});

test('creation accepts inclusive text and Sarajevo boundaries', async () => {
  const session = cookie(await login(resident));
  await createReport(session, {
    title: 'Šahta', description: 'Led na tlu', lat: 43.82, lng: 18.30,
  }).expect(201);
  await createReport(session, {
    title: 'Road '.repeat(15) + 'flood', description: 'Ice here. '.repeat(99) + 'Ice ahead.',
    lat: 43.88, lng: 18.45,
  }).expect(201);
});

test('meaningful text counts Unicode words, letter share and repeated characters', () => {
  const error = 'Describe the problem in words (at least 3 words)';
  for (const text of ['1231231231', 'asd', 'aaaaaaaaaaaa', '12345 abc 678 999', 'Ice on a', 'Ice on road......']) {
    assert.equal(meaningfulTextError(text, { minWords: 3 }), error);
  }
  assert.equal(meaningfulTextError('čć šž đć 123456', { minWords: 3 }), null);
  assert.equal(meaningfulTextError('čć šž đć 1234567', { minWords: 3 }), error);
  assert.equal(meaningfulTextError('Ice on road.....', { minWords: 3 }), null);
});

test('creation rejects offensive words in the title or the description', async () => {
  const session = cookie(await login(resident));
  const error = 'Please remove offensive words from the report';
  await createReport(session, { title: 'Fuuuck this pothole' }).expect(400, { error });
  await createReport(session, { description: 'Jebem ti ovu rupu na cesti' }).expect(400, { error });
  await createReport(session, { title: 'Hljeb na cesti', description: 'Žlijeb je pun lišća i vode.' }).expect(201);
});

test('creation rejects meaningless titles and descriptions after length checks', async () => {
  const session = cookie(await login(resident));
  for (const title of ['1231231231', '!!!???', 'aaaaaaaaaaaa', '12345 abc 678 999', 'a b c']) {
    await createReport(session, { title }).expect(400, { error: 'Use words in the title, not only numbers or symbols' });
  }
  for (const description of ['Two words!', 'Ice on road!!!!!!', '12345 abc 678 999']) {
    await createReport(session, { description }).expect(400, { error: 'Describe the problem in words (at least 3 words)' });
  }
  await createReport(session, { title: '12345', description: 'asd' }).expect(400, {
    error: 'Description must be between 10 and 1000 characters',
  });
});

test('Bosnian and seeded English titles and descriptions pass report validation', () => {
  const bosnian = { ...problem, title: 'Rupa na cesti kod škole', description: 'Rupa na cesti kod škole' };
  for (const { title, description, category, lat, lng } of [bosnian, ...seeded.reports]) {
    assert.equal(reportError(title, description, category, lat, lng), null, title);
  }
});

test('creation rejects short, oversized, missing and non-text titles and descriptions', async () => {
  const session = cookie(await login(resident));
  for (const title of ['  abcd  ', 'a'.repeat(81), undefined, 12345]) {
    await createReport(session, { title }).expect(400, { error: 'Title must be between 5 and 80 characters' });
  }
  for (const description of [' 123456789 ', 'b'.repeat(1001), undefined, ['bad']]) {
    await createReport(session, { description }).expect(400, {
      error: 'Description must be between 10 and 1000 characters',
    });
  }
});

test('creation rejects unknown or missing categories and invalid coordinates', async () => {
  const session = cookie(await login(resident));
  for (const category of ['other', undefined, ['roads']]) {
    await createReport(session, { category }).expect(400, { error: 'Invalid category' });
  }
  for (const changes of [
    { lat: 43.8199 }, { lat: 43.8801 }, { lng: 18.2999 }, { lng: 18.4501 },
    { lat: '43.85' }, { lng: null }, { lat: undefined }, { lng: [18.42] },
  ]) {
    await createReport(session, changes).expect(400, { error: 'Pick a location inside Sarajevo' });
  }
  assert.deepEqual(snapshot().reports, seeded.reports);
});

test('signed-out users cannot create, list their reports or change support', async () => {
  const error = { error: 'Please sign in' };
  const { code } = seeded.reports[0];
  await createReport().expect(401, error);
  await get('/reports/mine').expect(401, error);
  await supportReport(null, code).expect(401, error);
  await supportReport(null, code, 'delete').expect(401, error);
});

test('staff cannot create, list their reports or change support', async () => {
  const session = cookie(await login(admin));
  const error = { error: 'Staff accounts cannot report or support' };
  const { code } = seeded.reports[0];
  await createReport(session).expect(403, error);
  await get('/reports/mine', session).expect(403, error);
  await supportReport(session, code).expect(403, error);
  await supportReport(session, code, 'delete').expect(403, error);
});

test('ten creations per rolling hour are shared across sessions but separate for each resident', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const session = cookie(await login(resident));
  const secondSession = cookie(await login(resident));
  await createReport(session, { title: '' }).expect(400);
  await createReport(session).expect(201);
  t.mock.timers.tick(1000);
  const attempts = await Promise.all(Array.from({ length: 10 }, () => createReport(session)));
  assert.equal(attempts.filter(res => res.status === 201).length, 9);
  assert.equal(attempts.filter(res => res.status === 429).length, 1);
  await reportForm(session).attach('photo', jpeg, 'photo.jpg').expect(429);
  assert.deepEqual(await readdir(uploadsDir), []);
  const { reports } = snapshot();
  assert.equal(reports.length, 26);
  assert.equal(new Set(reports.map(report => report.code)).size, 26);
  await createReport(cookie(await login(otherResident))).expect(201);
  t.mock.timers.tick(60 * 60 * 1000 - 1001);
  await createReport(secondSession).expect(429);
  t.mock.timers.tick(1);
  await createReport(secondSession).expect(201);
  await createReport(session).expect(429);
});

test('a fresh app enforces the stored quota but still returns an earlier submission', async () => {
  const session = cookie(await login(resident));
  const requestId = 'Report-1';
  const { body: { report } } = await createReport(session, { requestId }).expect(201);
  for (let i = 0; i < 9; i++) await createReport(session).expect(201);

  restartApp();
  const newSession = cookie(await login(resident));
  await createReport(newSession).expect(429, { error: 'You can create up to 10 reports per hour' });
  await createReport(newSession, { requestId }).expect(200, { report, duplicate: true });
  assert.equal(snapshot().reports.length, seeded.reports.length + 10);
});

test('only one of two parallel creates can take the last hourly slot', async () => {
  const session = cookie(await login(resident));
  for (let i = 0; i < 9; i++) await createReport(session).expect(201);
  const results = await Promise.all([createReport(session), createReport(session)]);
  assert.deepEqual(results.map(res => res.status).sort(), [201, 429]);
  assert.equal(snapshot().reports.length, seeded.reports.length + 10);
});

test('a repeated requestId returns the original report and stays private', async () => {
  const session = cookie(await login(resident));
  const requestId = 'A'.repeat(64);
  const { body: { report } } = await createReport(session, { requestId }).expect(201);
  await createReport(session, { requestId }).expect(200, { report, duplicate: true });
  const { reports } = snapshot();
  assert.equal(reports.length, seeded.reports.length + 1);
  assert.equal(reports[0].requestId, requestId);
  assert.equal(reports[0].id, report.id);
  await get('/reports/' + report.code).expect(200);
  await get('/reports').expect(200);
  await get('/reports/mine', session).expect(200);
});

test('parallel submissions with one requestId create just one report', async () => {
  const session = cookie(await login(resident));
  const submit = () => createReport(session, { requestId: 'same-form' });
  const results = await Promise.all([submit(), submit()]);
  const [retry, created] = results.sort((a, b) => a.status - b.status);
  assert.equal(created.status, 201);
  assert.equal(retry.status, 200);
  assert.deepEqual(retry.body, { report: created.body.report, duplicate: true });
  assert.equal(snapshot().reports.length, seeded.reports.length + 1);
});

test('different residents can use the same requestId independently', async () => {
  const requestId = 'shared-id';
  const first = await createReport(cookie(await login(resident)), { requestId }).expect(201);
  const second = await createReport(cookie(await login(otherResident)), { requestId }).expect(201);
  assert.notEqual(first.body.report.id, second.body.report.id);
  assert.equal(second.body.report.isMine, true);
});

test('invalid request IDs are rejected without trimming or coercion', async () => {
  const session = cookie(await login(resident));
  for (const requestId of ['', '1234567', 'a'.repeat(65), 'bad_form', ' 12345678', 12345678, null, ['12345678']]) {
    await createReport(session, { requestId }).expect(400, { error: 'Invalid request' });
  }
  await reportForm(session, { requestId: 'bad form' }).expect(400, { error: 'Invalid request' });
  assert.deepEqual(snapshot().reports, seeded.reports);
});

test('nearby includes open and in-progress reports of the same category within 150 meters', async () => {
  const lat = 43.85;
  const lng = 18.4;
  const base = { ...seeded.reports[0], lat, lng };
  // At this latitude 0.00186 degrees east is about 149 m, and 0.00189 is about 152 m.
  const reports: StoredReport[] = [
    { ...base, id: 'CF-OPEN01', code: 'CF-OPEN01', lng: lng + 0.00186 },
    { ...base, id: 'CF-WORK02', code: 'CF-WORK02', status: 'in_progress', lat: lat - 0.00134 },
    { ...base, id: 'CF-FAR003', code: 'CF-FAR003', lng: lng + 0.00189 },
    { ...base, id: 'CF-FAR004', code: 'CF-FAR004', lat: lat + 0.00136 },
    { ...base, id: 'CF-DONE05', code: 'CF-DONE05', status: 'fixed' },
    { ...base, id: 'CF-BINS06', code: 'CF-BINS06', category: 'garbage' },
  ];
  await resetDatabase({ ...seeded, reports });
  const { body } = await get('/reports/nearby').query({ lat, lng, category: 'roads' }).expect(200);
  assert.deepEqual(body.reports.map((report: { code: string }) => report.code).sort(), ['CF-OPEN01', 'CF-WORK02']);
  assert.ok(body.reports.every((report: object) => !('supportedByMe' in report)));
  await get('/reports/nearby').query({ lat, lng, category: 'streetlights' }).expect(200, { reports: [] });
});

test('nearby requires one valid category and two coordinates in Sarajevo', async () => {
  const query = { lat: 43.85, lng: 18.4, category: 'roads' };
  for (const category of ['invalid', undefined, ['roads', 'garbage']]) {
    await get('/reports/nearby').query({ ...query, category }).expect(400, { error: 'Invalid category' });
  }
  for (const changes of [{ lat: 43.8 }, { lng: '18.4x' }, { lng: undefined }, { lat: [43.85, 43.86] }]) {
    await get('/reports/nearby').query({ ...query, ...changes }).expect(400, {
      error: 'Pick a location inside Sarajevo',
    });
  }
});

test('mine lists only reports created by the signed-in resident, newest first', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const session = cookie(await login(otherResident));
  const other = cookie(await login(resident));
  await get('/reports/mine', session).expect(200, { reports: [] });
  const first = await createReport(session).expect(201);
  const theirs = await createReport(other).expect(201);
  await supportReport(session, theirs.body.report.code).expect(200);
  t.mock.timers.tick(1000);
  const second = await createReport(session, { title: 'Uneven path' }).expect(201);
  await get('/reports/mine', session).expect(200, {
    reports: [second.body.report, first.body.report],
  });
});

test('tracking is case-insensitive and returns full history without sign-in', async () => {
  const fixed = seeded.reports.find(report => report.status === 'fixed')!;
  const { body: { report } } = await get('/reports/' + fixed.code.toLowerCase()).expect(200);
  assert.equal(report.code, fixed.code);
  assert.deepEqual(report.history, englishHistory(fixed));
  assert.equal(report.supporters, fixed.supporterIds.length);
  assert.equal('supportedByMe' in report, false);
});

test('every sample report and human history note has Bosnian text', () => {
  for (const report of seeded.reports) {
    const { title, description } = report.translations!.bs;
    assert.ok(title.trim() && title !== report.title);
    assert.ok(description.trim() && description !== report.description);
    for (const entry of report.history.slice(1)) {
      const { note } = entry.translations!.bs;
      assert.ok(note.trim() && note !== entry.note);
    }
  }
});

test('tracking selects Bosnian seed text on request and defaults to English', async () => {
  const sample = seeded.reports.find(report => report.code === 'CF-9BG4XT')!;
  const path = '/reports/' + sample.code;
  const { body: { report } } = await get(path).set('Accept-Language', 'bs').expect(200);
  assert.equal(report.title, 'Prepuni kontejneri iza tržnog centra na Grbavici');
  assert.equal(report.description, sample.translations!.bs.description);
  assert.notEqual(report.description, sample.description);
  assert.equal(report.history[0].note, 'Report received');
  assert.equal(report.history[1].note, 'Dodatni odvoz smeća zakazan je za danas poslijepodne');

  const english = await get(path).set('Accept-Language', 'en').expect(200);
  assert.equal(english.body.report.title, sample.title);
  assert.equal(english.body.report.description, sample.description);
  assert.deepEqual(english.body.report.history, englishHistory(sample));
  await get(path).expect(200, english.body);
});

test('switching language preserves a resident’s own words', async () => {
  const session = cookie(await login(resident));
  const { body } = await createReport(session).expect(201);
  await get('/reports/' + body.report.code, session).set('Accept-Language', 'bs').expect(200, body);
});

test('tracking and changing support for an unknown code return the same 404', async () => {
  const error = { error: 'No report with this tracking code' };
  const session = cookie(await login(resident));
  await get('/reports/CF-000000').expect(404, error);
  await supportReport(session, 'CF-000000').expect(404, error);
  await supportReport(session, 'CF-000000', 'delete').expect(404, error);
});

test('support is idempotent in both directions and preserves other residents’ votes', async () => {
  const { code, supporterIds } = seeded.reports[0];
  const initial = supporterIds.length;
  const session = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  const added = { supporters: initial + 1, supportedByMe: true };
  await Promise.all([
    supportReport(session, code.toLowerCase()).expect(200, added),
    supportReport(session, code).expect(200, added),
  ]);
  await supportReport(other, code).expect(200, { supporters: initial + 2, supportedByMe: true });
  for (let i = 0; i < 2; i++) {
    await supportReport(session, code, 'delete').expect(200, {
      supporters: initial + 1, supportedByMe: false,
    });
  }
  const { reports } = snapshot();
  assert.deepEqual(reports[0].supporterIds, [...supporterIds, otherResident.id]);
});

test('a resident cannot add support to their own report', async () => {
  const session = cookie(await login(resident));
  const { body: { report } } = await createReport(session).expect(201);
  await supportReport(session, report.code).expect(403, { error: 'You cannot support your own report' });
  await get('/reports/' + report.code, session).expect(200, { report });
});

test('list, nearby and tracking show personal support only to the signed-in user', async () => {
  const { code, lat, lng, category } = seeded.reports[0];
  const session = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  await supportReport(session, code).expect(200);
  for (const path of ['/reports', '/reports/nearby?' + new URLSearchParams({ lat: String(lat), lng: String(lng), category }), '/reports/' + code]) {
    for (const [token, expected] of [[session, true], [other, false], [null, undefined]] as const) {
      const { body } = await get(path, token).expect(200);
      const report = body.report ?? body.reports.find((item: { code: string }) => item.code === code)!;
      assert.equal(report.supporters, 13);
      assert.equal(report.supportedByMe, expected);
    }
  }
});

test('isMine marks only the signed-in author and never exposes authorId', async () => {
  const author = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  const { body: { report } } = await createReport(author).expect(201);
  assert.equal(report.isMine, true);
  const { body: seenByOther } = await get('/reports/' + report.code, other).expect(200);
  assert.equal(seenByOther.report.isMine, false);
  const { body: seenSignedOut } = await get('/reports/' + report.code).expect(200);
  assert.equal('isMine' in seenSignedOut.report, false);
  assert.equal('authorId' in seenSignedOut.report, false);
});

test('resident impact and severity survive tracking and staff review, invalid choices are rejected', async () => {
  const user = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const fields = { affectedGroups: 'disabled,older,children', accessEffects: 'blocked,detour', severity: 'high' };
  const { report } = (await createReport(user, fields).expect(201)).body;
  const tracked = (await get('/reports/' + report.code)).body.report;
  const queued = (await get('/admin/reports', staff)).body.reports.find((row: { code: string }) => row.code === report.code);
  for (const item of [report, tracked, queued]) {
    for (const [key, value] of Object.entries(fields)) assert.equal(item[key], value);
  }
  for (const invalid of [{ severity: 'urgent' }, { affectedGroups: 'older,older' }, { accessEffects: 'fake' },
    { affectedGroups: ['children'] }]) await createReport(user, invalid).expect(400);
});

test('only the author can delete via the resident endpoint', async () => {
  const { default: request } = await import('supertest');
  const { app } = await import('./helpers.ts');
  const user = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  const { report } = (await createReport(user, { severity: 'high' })).body;
  const url = '/api/reports/' + report.code;
  await request(app).delete(url).expect(401);
  await request(app).delete(url).set('Cookie', other).expect(404);
  await get('/reports/' + report.code).expect(200);
  await request(app).delete(url).set('Cookie', user).expect(204);
  await get('/reports/' + report.code).expect(404);
});
