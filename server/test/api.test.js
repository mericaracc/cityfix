import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import request from 'supertest';
import { seedDatabase } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { neighborhoods, nearestNeighborhood } from '../src/neighborhoods.js';
import { readJson, replaceDatabase, seedFile } from '../src/store.js';

const { users } = await readJson(seedFile);
const resident = users.find(user => user.email === 'amra@example.com');
const otherResident = users.find(user => user.role === 'resident' && user.id !== resident.id);
const admin = users.find(user => user.role === 'admin');
const registration = { name: 'Sara Alić', email: 'sara@example.com', password: 'Testing123' };
const directory = await mkdtemp(join(tmpdir(), 'cityfix-'));
const dbFile = join(directory, 'test.json');
const uploadsDir = join(directory, 'uploads');
let seeded;
let app;

before(async () => {
  process.env.NODE_ENV = 'test';
  await seedDatabase(dbFile);
  seeded = await readJson(dbFile);
});

beforeEach(async () => {
  await replaceDatabase(dbFile, seeded);
  await rm(uploadsDir, { recursive: true, force: true });
  app = createApp({ dbFile, uploadsDir });
});

after(() => rm(directory, { recursive: true, force: true }));

function checkResponse(res) {
  assert.doesNotMatch(res.text, /"(passwordHash|password|salt|authorId|supporterIds|stillBrokenIds|userId|fixedAt|requestId)"\s*:/);
  if (res.status >= 400) {
    assert.deepEqual(Object.keys(res.body), ['error']);
    assert.equal(typeof res.body.error, 'string');
    assert.ok(res.body.error.length > 0);
  }
}

function get(path) {
  return request(app).get('/api' + path).expect(checkResponse);
}

function post(path, body) {
  return request(app).post('/api/auth/' + path).send(body).expect(checkResponse);
}

function login({ email, password, role }, portal = role) {
  return post('login', { email, password, portal });
}

function cookie(res) {
  return res.headers['set-cookie'][0].split(';')[0];
}

test('health check returns JSON', async () => {
  await get('/health').expect(200, { ok: true });
});

test('seed stores salted hashes and unique, recent Sarajevo reports', () => {
  assert.equal(seeded.users.length, 3);
  assert.equal(new Set(seeded.users.map(user => user.salt)).size, 3);
  for (const user of seeded.users) {
    assert.equal('password' in user, false);
    assert.match(user.passwordHash, /^[a-f0-9]{128}$/);
  }
  assert.equal(new Set(seeded.reports.map(report => report.code)).size, 16);
  assert.equal(new Set(seeded.reports.map(report => report.neighborhood)).size, 10);
  for (const report of seeded.reports) {
    assert.equal(report.photo, null);
    assert.equal(report.afterPhoto, null);
    assert.match(report.code, /^CF-[A-Z0-9]{6}$/);
    assert.ok(report.lat >= 43.82 && report.lat <= 43.88);
    assert.ok(report.lng >= 18.30 && report.lng <= 18.45);
    const age = Date.now() - Date.parse(report.createdAt);
    assert.ok(age >= 0 && age < 60 * 86400000);
    if (report.status === 'fixed') {
      assert.ok(Date.parse(report.fixedAt) > Date.parse(report.createdAt));
      assert.ok(Date.parse(report.fixedAt) <= Date.now());
    }
  }
});

test('registration normalizes email, ignores role escalation and signs in a resident', async () => {
  const res = await post('register', {
    ...registration, email: ' Sara@Example.COM ', role: 'admin',
  }).expect(201);
  const { user } = res.body;
  assert.ok(user.id);
  assert.deepEqual(user, {
    id: user.id, name: registration.name, email: registration.email, role: 'resident',
  });
  await get('/auth/me').set('Cookie', cookie(res)).expect(200, { user });
  await login(registration, 'resident').expect(200, { user });
});

test('duplicate email is rejected regardless of case', async () => {
  await post('register', { ...registration, email: resident.email.toUpperCase() }).expect(409);
});

test('racing registrations cannot duplicate an email or lose a different user', async () => {
  const results = await Promise.all([
    post('register', registration),
    post('register', registration),
    post('register', { ...registration, email: 'lana@example.com' }),
  ]);
  assert.deepEqual(results.map(res => res.status).sort(), [201, 201, 409]);
  const data = await readJson(dbFile);
  assert.equal(data.users.length, 5);
  assert.equal(new Set(data.users.map(user => user.email)).size, 5);
});

test('registration rejects weak or oversized passwords', async () => {
  for (const password of ['abc1234', 'noDigits', '12345678', 'a'.repeat(72) + '1', null]) {
    await post('register', { ...registration, password }).expect(400);
  }
});

test('registration rejects invalid names and email addresses', async () => {
  for (const name of [' A ', 'B'.repeat(61), 42]) {
    await post('register', { ...registration, name }).expect(400);
  }
  await post('register', { ...registration, email: 'bad-address' }).expect(400);
});

test('resident login returns only public fields and an eight-hour session cookie', async () => {
  const { id, name, email, role } = resident;
  const res = await login(resident).expect(200, { user: { id, name, email, role } });
  const header = res.headers['set-cookie'][0];
  assert.match(header, /^cf_session=[a-f0-9]{64};/);
  assert.match(header, /HttpOnly/);
  assert.match(header, /SameSite=Lax/);
  assert.match(header, /Max-Age=28800/);
  assert.doesNotMatch(header, /Secure/);
});

test('production cookies are secure and unknown API routes still return JSON', async () => {
  process.env.NODE_ENV = 'production';
  try {
    app = createApp({ dbFile, uploadsDir });
    const res = await login(admin).expect(200);
    assert.match(res.headers['set-cookie'][0], /; Secure/);
    await get('/unknown').expect(404);
  } finally {
    process.env.NODE_ENV = 'test';
  }
});

test('wrong password and unknown email return the same generic error', async () => {
  const error = { error: 'Email or password is incorrect' };
  await login({ ...resident, password: 'incorrect' }).expect(401, error);
  await login({ ...resident, email: 'unknown@example.com' }).expect(401, error);
});

test('missing credentials or unsupported portal return 400', async () => {
  await post('login', {}).expect(400);
  await login(resident, 'staff').expect(400);
});

test('residents cannot use the admin portal', async () => {
  await login(resident, 'admin').expect(403, { error: 'This account cannot sign in here' });
});

test('admins cannot use the resident portal', async () => {
  await login(admin, 'resident').expect(403, { error: 'This account cannot sign in here' });
});

test('five failures block that email across portals until the 15-minute window ends', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  for (let i = 0; i < 5; i++) {
    await login({ ...resident, password: 'wrong' }).expect(401);
  }
  await login({ ...resident, email: resident.email.toUpperCase() }, 'admin').expect(429);
  await login(admin).expect(200);
  t.mock.timers.tick(15 * 60 * 1000 - 1);
  await login(resident).expect(429);
  t.mock.timers.tick(1);
  await login(resident).expect(200);
});

test('parallel failures share a single lockout counter', async () => {
  const attempts = Array.from({ length: 6 }, () => login({ ...resident, password: 'wrong' }));
  const responses = await Promise.all(attempts);
  assert.deepEqual(responses.map(res => res.status).sort(), [401, 401, 401, 401, 401, 429]);
});

test('me returns null without a valid cookie and the public user with one', async () => {
  await get('/auth/me').expect(200, { user: null });
  await get('/auth/me').set('Cookie', 'cf_session=unknown').expect(200, { user: null });
  const res = await login(resident).expect(200);
  await get('/auth/me').set('Cookie', cookie(res)).expect(200, res.body);
});

test('sessions expire after eight hours even when a client replays the cookie', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const res = await login(resident).expect(200);
  t.mock.timers.tick(8 * 60 * 60 * 1000);
  await get('/auth/me').set('Cookie', cookie(res)).expect(200, { user: null });
});

test('logout clears the cookie and invalidates the server session', async () => {
  const session = cookie(await login(resident));
  const res = await post('logout').set('Cookie', session).expect(204);
  assert.match(res.headers['set-cookie'][0], /^cf_session=;/);
  await get('/auth/me').set('Cookie', session).expect(200, { user: null });
  await post('logout').expect(204);
});

test('reports return the public fields, newest first, with repair statistics', async () => {
  // The on-disk order must not dictate the response order.
  await replaceDatabase(dbFile, { ...seeded, reports: seeded.reports.toReversed() });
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
  const reports = [{ ...seeded.reports[0], status: 'fixed' }];
  await replaceDatabase(dbFile, { ...seeded, reports });
  const { body } = await get('/reports').expect(200);
  assert.deepEqual(body.stats, { total: 1, fixed: 1, open: 0, inProgress: 0, avgDaysToFix: 0 });
});

test('category filter applies to both reports and statistics', async () => {
  const { body } = await get('/reports?category=streetlights').expect(200);
  assert.equal(body.reports.length, 4);
  assert.ok(body.reports.every(report => report.category === 'streetlights'));
  assert.deepEqual(body.stats, { total: 4, fixed: 2, open: 1, inProgress: 1, avgDaysToFix: 6.5 });
});

test('invalid, empty and repeated categories are rejected', async () => {
  await get('/reports?category=other').expect(400);
  await get('/reports?category=').expect(400);
  await get('/reports?category=roads&category=garbage').expect(400);
});

test('admin summary requires a session', async () => {
  await get('/admin/summary').expect(401);
});

test('admin summary rejects resident sessions', async () => {
  const session = cookie(await login(resident));
  await get('/admin/summary').set('Cookie', session).expect(403);
});

test('admin summary returns counts for every category, status and role', async () => {
  const session = cookie(await login(admin));
  await get('/admin/summary').set('Cookie', session).expect(200, {
    counts: {
      byStatus: { open: 7, in_progress: 4, fixed: 5 },
      byCategory: { roads: 4, garbage: 4, streetlights: 4, accessibility: 4 },
    },
    users: { residents: 2, admins: 1 },
  });
});

test('malformed requests and unknown endpoints return JSON errors', async () => {
  await post('login', '{').type('json').expect(400);
  await get('/missing').expect(404);
});

const problem = {
  title: 'Loose paving stones',
  description: 'The stones wobble near the fountain.',
  category: 'accessibility',
  lat: 43.8596,
  lng: 18.431,
};

function createReport(session, changes = {}) {
  const req = request(app).post('/api/reports').send({ ...problem, ...changes });
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

function supportReport(session, code, method = 'post') {
  const req = request(app)[method]('/api/reports/' + code + '/support');
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

test('seed preserves demo counts and shifts the entire timeline with each report', () => {
  const counts = [12, 23, 17, 31, 42, 19, 14, 28, 36, 11, 34, 22, 47, 8, 51, 16];
  for (const [index, report] of seeded.reports.entries()) {
    assert.ok(report.authorId === null || report.authorId === resident.id);
    assert.deepEqual(report.stillBrokenIds, []);
    assert.equal('supporters' in report, false);
    assert.deepEqual(report.supporterIds, Array.from({ length: counts[index] }, (_, i) => 'seed-' + (i + 1)));
    const { history } = report;
    assert.deepEqual(history[0], { status: 'open', at: report.createdAt, note: 'Report received' });
    assert.equal(history.at(-1).status, report.status);
    if (report.status === 'fixed') assert.equal(history.at(-1).at, report.fixedAt);
    if (report.status !== 'open') assert.ok(history.length >= 2 && history.length <= 3);
    for (let i = 1; i < history.length; i++) {
      assert.ok(history[i].note.trim());
      assert.ok(Date.parse(history[i].at) > Date.parse(history[i - 1].at));
      assert.ok(Date.parse(history[i].at) <= Date.now());
    }
  }
});

test('Amra owns three seeded reports, one fixed, with two unread history updates', () => {
  const mine = seeded.reports.filter(report => report.authorId === resident.id);
  assert.equal(mine.length, 3);
  assert.equal(mine.filter(report => report.status === 'fixed').length, 1);
  assert.equal(seeded.notifications.length, 2);
  assert.equal(new Set(seeded.notifications.map(item => item.code)).size, 2);
  for (const item of seeded.notifications) {
    const report = mine.find(report => report.code === item.code);
    assert.deepEqual(item, {
      id: item.id, userId: resident.id, code: report.code, title: report.title,
      ...report.history.at(-1), read: false,
    });
  }
});

test('all ten neighborhoods have a distinct center and nearby pins resolve to it', () => {
  const names = new Set(seeded.reports.map(report => report.neighborhood));
  assert.equal(neighborhoods.length, 10);
  assert.deepEqual(new Set(neighborhoods.map(center => center.name)), names);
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
    photo: null, afterPhoto: null,
    status: 'open', neighborhood: 'Baščaršija', supporters: 0, supportedByMe: false, isMine: true,
    stillBroken: 0, stillBrokenByMe: false,
    history: [{ status: 'open', at: report.createdAt, note: 'Report received' }],
  });
  const { reports } = await readJson(dbFile);
  const stored = reports.find(item => item.id === report.id);
  assert.equal(stored.authorId, resident.id);
  assert.equal(stored.photo, null);
  assert.equal(stored.afterPhoto, null);
  assert.deepEqual(stored.supporterIds, []);
  assert.deepEqual(stored.stillBrokenIds, []);
  assert.equal('supporters' in stored, false);
  await get('/reports/' + report.code).set('Cookie', session).expect(200, { report });
});

test('creation accepts inclusive text and Sarajevo boundaries', async () => {
  const session = cookie(await login(resident));
  await createReport(session, {
    title: 'a'.repeat(5), description: 'b'.repeat(10), lat: 43.82, lng: 18.30,
  }).expect(201);
  await createReport(session, {
    title: 'a'.repeat(80), description: 'b'.repeat(1000), lat: 43.88, lng: 18.45,
  }).expect(201);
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
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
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
  await get('/reports/mine').set('Cookie', session).expect(403, error);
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
  const { reports } = await readJson(dbFile);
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

  app = createApp({ dbFile, uploadsDir });
  const newSession = cookie(await login(resident));
  await createReport(newSession).expect(429, { error: 'You can create up to 10 reports per hour' });
  await createReport(newSession, { requestId }).expect(200, { report, duplicate: true });
  assert.equal((await readJson(dbFile)).reports.length, seeded.reports.length + 10);
});

test('only one of two parallel creates can take the last hourly slot', async () => {
  const session = cookie(await login(resident));
  for (let i = 0; i < 9; i++) await createReport(session).expect(201);
  const results = await Promise.all([createReport(session), createReport(session)]);
  assert.deepEqual(results.map(res => res.status).sort(), [201, 429]);
  assert.equal((await readJson(dbFile)).reports.length, seeded.reports.length + 10);
});

test('a repeated requestId returns the original report and stays private', async () => {
  const session = cookie(await login(resident));
  const requestId = 'A'.repeat(64);
  const { body: { report } } = await createReport(session, { requestId }).expect(201);
  await createReport(session, { requestId }).expect(200, { report, duplicate: true });
  const { reports } = await readJson(dbFile);
  assert.equal(reports.length, seeded.reports.length + 1);
  assert.equal(reports[0].requestId, requestId);
  assert.equal(reports[0].id, report.id);
  await get('/reports/' + report.code).expect(200);
  await get('/reports').expect(200);
  await get('/reports/mine').set('Cookie', session).expect(200);
});

test('parallel submissions with one requestId create just one report', async () => {
  const session = cookie(await login(resident));
  const submit = () => createReport(session, { requestId: 'same-form' });
  const results = await Promise.all([submit(), submit()]);
  const [retry, created] = results.sort((a, b) => a.status - b.status);
  assert.equal(created.status, 201);
  assert.equal(retry.status, 200);
  assert.deepEqual(retry.body, { report: created.body.report, duplicate: true });
  assert.equal((await readJson(dbFile)).reports.length, seeded.reports.length + 1);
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
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('a failed write leaves the database and the creation quota intact', async t => {
  const session = cookie(await login(resident));
  t.mock.method(console, 'error', () => {});
  // Block the temporary file used by the store without touching the database.
  const temporary = dbFile + '.tmp';
  await mkdir(temporary);
  try {
    await createReport(session).expect(500, { error: 'Internal server error' });
    await reportForm(session).attach('photo', jpeg, 'photo.jpg').expect(500);
    assert.deepEqual(await readdir(uploadsDir), []);
  } finally {
    await rmdir(temporary);
  }
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
  for (let i = 0; i < 10; i++) await createReport(session).expect(201);
});

test('nearby includes open and in-progress reports of the same category within 150 meters', async () => {
  const lat = 43.85;
  const lng = 18.4;
  const base = { ...seeded.reports[0], lat, lng };
  // At this latitude 0.00186 degrees east is about 149 m, and 0.00189 is about 152 m.
  const reports = [
    { ...base, code: 'CF-OPEN01', lng: lng + 0.00186 },
    { ...base, code: 'CF-WORK02', status: 'in_progress', lat: lat - 0.00134 },
    { ...base, code: 'CF-FAR003', lng: lng + 0.00189 },
    { ...base, code: 'CF-FAR004', lat: lat + 0.00136 },
    { ...base, code: 'CF-DONE05', status: 'fixed' },
    { ...base, code: 'CF-BINS06', category: 'garbage' },
  ];
  await replaceDatabase(dbFile, { ...seeded, reports });
  const { body } = await get('/reports/nearby').query({ lat, lng, category: 'roads' }).expect(200);
  assert.deepEqual(body.reports.map(report => report.code).sort(), ['CF-OPEN01', 'CF-WORK02']);
  assert.ok(body.reports.every(report => !('supportedByMe' in report)));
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
  await get('/reports/mine').set('Cookie', session).expect(200, { reports: [] });
  const first = await createReport(session).expect(201);
  const theirs = await createReport(other).expect(201);
  await supportReport(session, theirs.body.report.code).expect(200);
  t.mock.timers.tick(1000);
  const second = await createReport(session, { title: 'Uneven path' }).expect(201);
  await get('/reports/mine').set('Cookie', session).expect(200, {
    reports: [second.body.report, first.body.report],
  });
});

test('tracking is case-insensitive and returns full history without sign-in', async () => {
  const fixed = seeded.reports.find(report => report.status === 'fixed');
  const { body: { report } } = await get('/reports/' + fixed.code.toLowerCase()).expect(200);
  assert.equal(report.code, fixed.code);
  assert.deepEqual(report.history, fixed.history);
  assert.equal(report.supporters, fixed.supporterIds.length);
  assert.equal('supportedByMe' in report, false);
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
  const { reports } = await readJson(dbFile);
  assert.deepEqual(reports[0].supporterIds, [...supporterIds, otherResident.id]);
});

test('a resident cannot add support to their own report', async () => {
  const session = cookie(await login(resident));
  const { body: { report } } = await createReport(session).expect(201);
  await supportReport(session, report.code).expect(403, { error: 'You cannot support your own report' });
  await get('/reports/' + report.code).set('Cookie', session).expect(200, { report });
});

test('list, nearby and tracking show personal support only to the signed-in user', async () => {
  const { code, lat, lng, category } = seeded.reports[0];
  const session = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  await supportReport(session, code).expect(200);
  for (const path of ['/reports', '/reports/nearby?' + new URLSearchParams({ lat, lng, category }), '/reports/' + code]) {
    for (const [token, expected] of [[session, true], [other, false], [null, undefined]]) {
      const req = get(path);
      if (token) req.set('Cookie', token);
      const { body } = await req.expect(200);
      const report = body.report ?? body.reports.find(item => item.code === code);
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
  const { body: seenByOther } = await get('/reports/' + report.code).set('Cookie', other).expect(200);
  assert.equal(seenByOther.report.isMine, false);
  const { body: seenSignedOut } = await get('/reports/' + report.code).expect(200);
  assert.equal('isMine' in seenSignedOut.report, false);
  assert.equal('authorId' in seenSignedOut.report, false);
});

test('overlong emails are rejected before they reach the failed-attempt counter', async () => {
  const email = 'a'.repeat(300) + '@example.com';
  await post('login', { email, password: 'Whatever123', portal: 'resident' })
    .expect(400, { error: 'Email or password is too long' });
  await post('register', { name: 'Long Email', email, password: 'Whatever123' })
    .expect(400, { error: 'Enter a valid email address' });
});

function patchReport(session, code, body) {
  const req = request(app).patch('/api/admin/reports/' + code).send(body);
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

test('only admins can list the queue or change a status', async () => {
  const { code } = seeded.reports[0];
  const change = { status: 'in_progress', note: 'Crew assigned' };
  const signedOut = { error: 'Please sign in' };
  await get('/admin/reports').expect(401, signedOut);
  await patchReport(null, code, change).expect(401, signedOut);

  const session = cookie(await login(resident));
  const forbidden = { error: 'Administrator access required' };
  await get('/admin/reports').set('Cookie', session).expect(403, forbidden);
  await patchReport(session, code, change).expect(403, forbidden);
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('admin queue groups public reports by status, then most support, then oldest', async () => {
  const session = cookie(await login(admin));
  const [newer, working, older, popular] = seeded.reports;
  const fixed = seeded.reports.find(report => report.status === 'fixed');
  // Give two open reports equal support and put the newer one first on disk.
  const tied = { ...older, supporterIds: newer.supporterIds };
  const reports = [fixed, newer, working, tied, popular];
  await replaceDatabase(dbFile, { ...seeded, reports });

  const { body } = await get('/admin/reports').set('Cookie', session).expect(200);
  assert.deepEqual(body.reports.map(report => report.code), [
    popular.code, tied.code, newer.code, working.code, fixed.code,
  ]);
  const tracking = await get('/reports/' + popular.code).set('Cookie', session).expect(200);
  assert.deepEqual(body.reports[0], tracking.body.report);
});

test('admin queue filters by status, category or both', async () => {
  const session = cookie(await login(admin));
  for (const query of [{ status: 'open' }, { category: 'roads' }, { status: 'open', category: 'roads' }]) {
    const { body } = await get('/admin/reports').set('Cookie', session).query(query).expect(200);
    const expected = seeded.reports.filter(report =>
      Object.entries(query).every(([key, value]) => report[key] === value)
    );
    assert.deepEqual(body.reports.map(report => report.code).sort(), expected.map(report => report.code).sort());
  }
});

test('admin queue rejects unknown, empty and repeated filters', async () => {
  const session = cookie(await login(admin));
  for (const status of ['closed', '', ['open', 'fixed']]) {
    await get('/admin/reports').set('Cookie', session).query({ status }).expect(400, { error: 'Invalid status' });
  }
  for (const category of ['other', '', ['roads', 'garbage']]) {
    await get('/admin/reports').set('Cookie', session).query({ category }).expect(400, { error: 'Invalid category' });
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
  const history = [...original.history, { status: 'fixed', at, note: 'Repaired' }];
  assert.equal(fixed.body.report.code, code);
  assert.equal(fixed.body.report.status, 'fixed');
  assert.deepEqual(fixed.body.report.history, history);
  assert.equal((await readJson(dbFile)).reports[0].fixedAt, at);
  const tracking = await get('/reports/' + code).expect(200);
  assert.equal(tracking.body.report.status, 'fixed');
  assert.deepEqual(tracking.body.report.history, history);
  assert.equal((await get('/reports').expect(200)).body.stats.avgDaysToFix, 7);

  t.mock.timers.tick(1000);
  const note = 'Reopened for another look';
  const reopened = await patchReport(session, code, { status: 'open', note }).expect(200);
  history.push({ status: 'open', at: new Date().toISOString(), note });
  assert.deepEqual(reopened.body.report.history, history);
  assert.deepEqual((await readJson(dbFile)).reports[0], { ...original, history });
  assert.equal((await get('/reports').expect(200)).body.stats.avgDaysToFix, 6);
});

test('same status and unknown tracking code leave reports unchanged', async () => {
  const session = cookie(await login(admin));
  const { code, status } = seeded.reports[0];
  const change = { status, note: 'Reopened for another look' };
  await patchReport(session, code, change).expect(400, { error: 'Report already has this status' });
  await patchReport(session, 'CF-000000', change).expect(404, { error: 'No report with this tracking code' });
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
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
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('status notes accept 3 and 200 characters after trimming', async () => {
  const session = cookie(await login(admin));
  const { code } = seeded.reports[0];
  for (const [status, note] of [['in_progress', 'Due'], ['fixed', 'a'.repeat(200)]]) {
    const { body } = await patchReport(session, code, { status, note: ' ' + note + ' ' }).expect(200);
    assert.equal(body.report.history.at(-1).note, note);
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
  const { reports } = await readJson(dbFile);
  assert.equal(reports[0].status, 'in_progress');
  assert.equal(reports[0].history.length, history.length + 1);
});

// Tiny black squares. Each serves as the expected file after cleanup.
const jpeg = Buffer.from(
  '/9j/4AAQSkZJRgABAgAAAQABAAD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJ' +
  'CQgICAgJCQoKCgwMCwsODg4RERT/xABLAAEBAAAAAAAAAAAAAAAAAAAACAEBAAAAAAAAAAAAAAAAAAAAABABAAAAAAAA' +
  'AAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIAAgACAMBIgACEQADEQD/2gAMAwEAAhEDEQA/AJ/AB//Z', 'base64');
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAACXBIWXMAAAABAAAAAQBPJcTW' +
  'AAAAD0lEQVR4nGNkwAFYhpYEAAyAAB70sjDxAAAAAElFTkSuQmCC', 'base64');
const webp = Buffer.from('UklGRhoAAABXRUJQVlA4TA4AAAAvB8ABAAcQEf0PRET/Aw==', 'base64');
const photoError = { error: 'Photo must be a JPEG, PNG or WebP image up to 3 MB' };

function reportForm(session, changes = {}) {
  return request(app).post('/api/reports').set('Cookie', session)
    .field({ ...problem, ...changes }).expect(checkResponse);
}

function repairForm(session, code, changes = {}) {
  const withExif = Buffer.concat([webp, Buffer.from('EXIF\x0e\0\0\0Exif\0\0GPS Sara')]);
  withExif.writeUInt32LE(withExif.length - 8, 4);
  return request(app).patch('/api/admin/reports/' + code).set('Cookie', session)
    .field({ status: 'fixed', note: 'Repaired', ...changes })
    .attach('afterPhoto', withExif, 'repair.webp').expect(checkResponse);
}

test('a public JPEG contains no EXIF location or owner from the upload', async () => {
  const session = cookie(await login(resident));
  const app1 = Buffer.from('\xff\xe1\x00\x10Exif\0\0GPS Sara', 'latin1');
  const original = Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
  const { body: { report } } = await reportForm(session).attach('photo', original, 'phone.jpg').expect(201);
  const image = await request(app).get(report.photo).expect(200).expect('Content-Type', 'image/jpeg');
  assert.doesNotMatch(image.body.toString('latin1'), /Exif|GPS|Sara/);
  assert.deepEqual(image.body, jpeg);
});

test('multipart reports use numeric coordinates and serve a UUID photo named by its bytes', async () => {
  const session = cookie(await login(resident));
  // Insert a text chunk with its checksum just before IEND.
  const text = Buffer.from('\0\0\0\x0etEXtOwner\0GPS Sara\x05\xe8\x38\x72', 'latin1');
  const original = Buffer.concat([png.subarray(0, -12), text, png.subarray(-12)]);
  // The browser says JPEG, but the actual bytes are PNG.
  const { body: { report } } = await reportForm(session).attach('photo', original, 'original.jpg').expect(201);
  assert.equal(report.lat, problem.lat);
  assert.equal(report.lng, problem.lng);
  assert.equal(report.afterPhoto, null);
  assert.match(report.photo, /^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.png$/);
  const name = report.photo.split('/').at(-1);
  assert.deepEqual(await readdir(uploadsDir), [name]);
  assert.deepEqual(await readFile(join(uploadsDir, name)), png);
  const tracking = await get('/reports/' + report.code).expect(200);
  assert.equal(tracking.body.report.photo, report.photo);
  const image = await request(app).get(report.photo).expect(200)
    .expect('Content-Type', 'image/png')
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', /max-age=31536000, immutable/);
  assert.deepEqual(image.body, png);
});

test('a multipart retry discards the new upload and keeps the original photo', async () => {
  const session = cookie(await login(resident));
  const fields = { requestId: 'photo-retry' };
  const { body: { report } } = await reportForm(session, fields).attach('photo', png, 'first.png').expect(201);
  await reportForm(session, fields).attach('photo', jpeg, 'retry.jpg').expect(200, { report, duplicate: true });
  assert.deepEqual(await readdir(uploadsDir), [report.photo.split('/').at(-1)]);
  const image = await request(app).get(report.photo).expect(200);
  assert.deepEqual(image.body, png);
});

test('multipart requests can omit both photos', async () => {
  const session = cookie(await login(resident));
  const { body: { report } } = await reportForm(session).expect(201);
  assert.equal(report.photo, null);
  const staff = cookie(await login(admin));
  const fixed = await request(app).patch('/api/admin/reports/' + report.code)
    .set('Cookie', staff).field({ status: 'fixed', note: 'Repaired' }).expect(200);
  assert.equal(fixed.body.report.afterPhoto, null);
  assert.deepEqual(await readdir(uploadsDir), []);
});

test('incorrect signatures and truncated images leave no files or reports', async () => {
  const session = cookie(await login(resident));
  for (const bytes of [Buffer.from('GIF89a'), jpeg.subarray(0, 2), png.subarray(0, 7),
    Buffer.from('RIFF1234WAVE'), Buffer.from('FAKE1234WEBP'),
    jpeg.subarray(0, -2), png.subarray(0, -1), webp.subarray(0, -1)]) {
    await reportForm(session).attach('photo', bytes, 'photo.jpg').expect(400, photoError);
  }
  assert.deepEqual(await readdir(uploadsDir), []);
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('Multer rejects unexpected fields and extra photos without keeping the first file', async () => {
  const session = cookie(await login(resident));
  await reportForm(session).attach('afterPhoto', jpeg, 'test.jpg').expect(400, photoError);
  await reportForm(session).attach('photo', jpeg, 'one.jpg')
    .attach('photo', png, 'two.png').expect(400, photoError);
  assert.deepEqual(await readdir(uploadsDir), []);
});

test('3 MB JPEG is accepted, one byte more is rejected and cleaned up', async () => {
  const session = cookie(await login(resident));
  // JPEG allows extra FF fill bytes before a marker.
  const padding = Buffer.alloc(3 * 1024 * 1024 - jpeg.length, 0xff);
  const limit = Buffer.concat([jpeg.subarray(0, 2), padding, jpeg.subarray(2)]);
  const oversized = Buffer.concat([limit.subarray(0, 2), Buffer.from([0xff]), limit.subarray(2)]);
  await reportForm(session).attach('photo', oversized, 'large.jpg').expect(400, photoError);
  assert.deepEqual(await readdir(uploadsDir), []);
  const res = await reportForm(session).attach('photo', limit, 'limit.jpg').expect(201);
  assert.match(res.body.report.photo, /\.jpg$/);
});

test('invalid report fields and forbidden uploads leave no files', async () => {
  const session = cookie(await login(resident));
  const staff = cookie(await login(admin));
  await reportForm(session, { title: 'Bad' }).attach('photo', jpeg, 'test.jpg')
    .expect(400, { error: 'Title must be between 5 and 80 characters' });
  await reportForm(staff).attach('photo', png, 'test.png').expect(403);
  await repairForm(session, seeded.reports[0].code).expect(403);
  assert.deepEqual(await readdir(uploadsDir), []);
});

test('after photos require a valid change to fixed and are removed on any rejection', async () => {
  const session = cookie(await login(admin));
  const { code } = seeded.reports[0];
  await repairForm(session, code, { status: 'in_progress' }).expect(400, {
    error: 'An after photo can only be added when marking fixed',
  });
  await repairForm(session, code, { note: ' ' }).expect(400);
  await repairForm(session, 'CF-000000').expect(404);
  const fixed = seeded.reports.find(report => report.status === 'fixed');
  await repairForm(session, fixed.code).expect(400, { error: 'Report already has this status' });
  assert.deepEqual(await readdir(uploadsDir), []);
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('marking fixed saves the after photo and reopening preserves both photos', async () => {
  const session = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(session).attach('photo', jpeg, 'before.jpg').expect(201);
  const fixed = await repairForm(staff, report.code).expect(200);
  const { afterPhoto } = fixed.body.report;
  assert.match(afterPhoto, /^\/uploads\/[a-f0-9-]{36}\.webp$/);
  assert.equal(fixed.body.report.photo, report.photo);
  assert.equal((await readJson(dbFile)).reports[0].afterPhoto, afterPhoto);
  const image = await request(app).get(afterPhoto).expect(200).expect('Content-Type', 'image/webp');
  assert.deepEqual(image.body, webp);
  await patchReport(staff, report.code, { status: 'open', note: 'Reopened' }).expect(200);
  const tracking = await get('/reports/' + report.code).expect(200);
  assert.equal(tracking.body.report.photo, report.photo);
  assert.equal(tracking.body.report.afterPhoto, afterPhoto);

  // Fixing again with a new after photo deletes the old file instead of leaving it public.
  const refixed = await repairForm(staff, report.code).expect(200);
  assert.notEqual(refixed.body.report.afterPhoto, afterPhoto);
  await request(app).get(afterPhoto).expect(404);
  const files = await readdir(uploadsDir);
  assert.equal(files.includes(afterPhoto.split('/').pop()), false);
  assert.equal(files.length, 2); // the before photo and the new after photo
});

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
  assert.deepEqual(body.topOpen.map(report => report.supporters), [42, 36, 31, 28, 23]);
  const tracking = await get('/reports/CF-K3SZ62').expect(200);
  assert.deepEqual(body.topOpen[0], tracking.body.report);
});

test('city status reflects a new fix, including the average, recent count and top five', async t => {
  const popular = seeded.reports.find(report => report.code === 'CF-K3SZ62');
  // Eight days brings the total to 38 days across six repairs.
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(popular.createdAt) + 8 * 86400000 });
  const session = cookie(await login(admin));
  await patchReport(session, popular.code, { status: 'fixed', note: 'Repaired' }).expect(200);
  const { body } = await get('/status').set('Cookie', session).expect(200);
  assert.deepEqual(body.totals, { reports: 16, open: 7, inProgress: 3, fixed: 6 });
  assert.equal(body.fixedLast30Days, 3);
  assert.equal(body.avgDaysToFix, 6.3);
  assert.deepEqual(body.byNeighborhood.find(row => row.name === 'Ciglane'), {
    name: 'Ciglane', open: 0, inProgress: 0, fixed: 1, avgDaysToFix: 8,
  });
  assert.deepEqual(body.byCategory.find(row => row.category === 'accessibility'), {
    category: 'accessibility', open: 2, inProgress: 0, fixed: 2,
  });
  assert.deepEqual(body.topOpen.map(report => report.supporters), [36, 31, 28, 23, 19]);
  assert.equal(body.topOpen[0].supportedByMe, false);
});

test('city status returns null averages without repairs and includes empty neighborhoods', async () => {
  await replaceDatabase(dbFile, { ...seeded, reports: [seeded.reports[0]] });
  const { body } = await get('/status').expect(200);
  assert.equal(body.avgDaysToFix, null);
  assert.equal(body.fixedLast30Days, 0);
  assert.equal(body.byNeighborhood.length, 10);
  assert.ok(body.byNeighborhood.every(row => row.avgDaysToFix === null));
  assert.deepEqual(body.byNeighborhood[0], {
    name: 'Baščaršija', open: 0, inProgress: 0, fixed: 0, avgDaysToFix: null,
  });
  assert.equal(body.byCategory.length, 4);
  assert.equal(body.topOpen.length, 1);
});

function markRead(session) {
  const req = request(app).post('/api/notifications/read');
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

function stillBroken(session, code) {
  const req = request(app).post('/api/reports/' + code + '/still-broken');
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

test('both notification endpoints require sign-in', async () => {
  await get('/notifications').expect(401);
  await markRead().expect(401);
});

test('an admin update notifies only the author and real supporters, once each', async () => {
  const staff = cookie(await login(admin));
  const author = cookie(await login(resident));
  const supporter = cookie(await login(otherResident));
  const original = seeded.reports.find(report => report.authorId === resident.id && report.status === 'open');
  const { code, title } = original;
  // Even if the acting admin once supported this report, skip their own update.
  const reportWithStaff = { ...original, supporterIds: [...original.supporterIds, admin.id] };
  await replaceDatabase(dbFile, { ...seeded, reports: [reportWithStaff] });
  await supportReport(supporter, code).expect(200);
  const change = { status: 'in_progress', note: '  Crew assigned  ' };
  const { body: { report } } = await patchReport(staff, code, change).expect(200);
  await patchReport(staff, code, change).expect(400);

  const { notifications } = await readJson(dbFile);
  const added = notifications.filter(item => item.code === code);
  assert.deepEqual(added.map(item => item.userId).sort(), [resident.id, otherResident.id].sort());
  assert.notEqual(added[0].id, added[1].id);
  await get('/notifications').set('Cookie', staff).expect(200, { notifications: [], unread: 0 });
  const inbox = await get('/notifications').set('Cookie', supporter).expect(200);
  const update = inbox.body.notifications[0];
  assert.ok(update.id);
  assert.deepEqual(inbox.body, {
    notifications: [{ id: update.id, code, title, ...report.history.at(-1), read: false }], unread: 1,
  });
  const own = await get('/notifications').set('Cookie', author).expect(200);
  assert.equal(own.body.unread, 3);
  assert.equal(own.body.notifications[0].code, code);
  await markRead(author).expect(200, { unread: 0 });
  await get('/notifications').set('Cookie', supporter).expect(200, inbox.body);
});

test('each inbox keeps 50, shows the newest 20 and counts and marks all unread', async () => {
  const staff = cookie(await login(admin));
  const session = cookie(await login(resident));
  const notifications = Array.from({ length: 50 }, (_, i) => ({
    ...seeded.notifications[0], id: 'old-' + i, at: new Date(i * 1000).toISOString(),
  }));
  const other = { ...seeded.notifications[1], userId: otherResident.id };
  await replaceDatabase(dbFile, { ...seeded, notifications: [...notifications, other] });
  const { code } = notifications[0];
  await patchReport(staff, code, { status: 'fixed', note: 'Repaired' }).expect(200);
  const data = await readJson(dbFile);
  assert.equal(data.notifications.length, 51);
  assert.ok(!data.notifications.some(item => item.id === 'old-0'));
  await replaceDatabase(dbFile, { ...data, notifications: data.notifications.toReversed() });
  const { body } = await get('/notifications').set('Cookie', session).expect(200);
  assert.equal(body.unread, 50);
  assert.equal(body.notifications.length, 20);
  assert.equal(body.notifications[0].note, 'Repaired');
  assert.deepEqual(body.notifications.slice(1).map(item => item.id),
    notifications.slice(-19).toReversed().map(item => item.id));
  await markRead(session).expect(200, { unread: 0 });
  const read = await get('/notifications').set('Cookie', session).expect(200);
  assert.equal(read.body.unread, 0);
  assert.ok(read.body.notifications.every(item => item.read));
  assert.deepEqual((await readJson(dbFile)).notifications.filter(item => !item.read), [other]);
});

test('only residents can mark a known, fixed report as still broken', async () => {
  const staff = cookie(await login(admin));
  const session = cookie(await login(resident));
  const { code } = seeded.reports.find(report => report.status === 'fixed');
  await stillBroken(null, code).expect(401, { error: 'Please sign in' });
  await stillBroken(staff, code).expect(403, { error: 'Staff accounts cannot report or support' });
  await stillBroken(session, 'CF-000000').expect(404, { error: 'No report with this tracking code' });
  for (const status of ['open', 'in_progress']) {
    const report = seeded.reports.find(item => item.status === status);
    await stillBroken(session, report.code).expect(400, {
      error: 'Only fixed reports can be marked as still broken',
    });
  }
  assert.deepEqual(await readJson(dbFile), seeded);
});

test('the author reopens immediately and only supporters and admins are notified', async () => {
  const secondAdmin = { ...seeded.users.find(user => user.role === 'admin'), id: 'staff2', email: 'staff2@example.com' };
  await replaceDatabase(dbFile, { ...seeded, users: [...seeded.users, secondAdmin] });
  const author = cookie(await login(resident));
  const supporter = cookie(await login(otherResident));
  const staff = cookie(await login(admin));
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id);
  const { code, title } = fixed;
  await supportReport(supporter, code).expect(200);
  const { body: { report } } = await stillBroken(author, code.toLowerCase()).expect(200);
  assert.equal(report.status, 'open');
  assert.equal(report.stillBroken, 0);
  assert.equal(report.stillBrokenByMe, false);
  const entry = report.history.at(-1);
  assert.ok(Number.isFinite(Date.parse(entry.at)));
  assert.deepEqual(report.history, [...fixed.history, {
    status: 'open', at: entry.at, note: 'Reopened — residents say it is still broken',
  }]);
  const data = await readJson(dbFile);
  const stored = data.reports.find(item => item.code === code);
  assert.equal('fixedAt' in stored, false);
  assert.deepEqual(stored.stillBrokenIds, []);
  assert.deepEqual(stored.history, report.history);
  assert.deepEqual(data.notifications.filter(item => item.userId === resident.id), seeded.notifications);
  const recipients = data.notifications.filter(item => item.status === 'open').map(item => item.userId);
  assert.deepEqual(recipients.sort(), [admin.id, secondAdmin.id, otherResident.id].sort());
  for (const session of [staff, supporter]) {
    const { body } = await get('/notifications').set('Cookie', session).expect(200);
    assert.deepEqual(body, {
      notifications: [{ id: body.notifications[0].id, code, title, ...entry, read: false }], unread: 1,
    });
  }
  await markRead(staff).expect(200, { unread: 0 });
});

test('two distinct non-authors reopen a report, even with simultaneous repeat votes', async () => {
  const first = cookie(await login(otherResident));
  const second = cookie(await post('register', registration).expect(201));
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id);
  const { code } = fixed;
  await supportReport(second, code).expect(200);
  const votes = await Promise.all([stillBroken(first, code).expect(200), stillBroken(first, code).expect(200)]);
  for (const { body: { report } } of votes) {
    assert.equal(report.stillBroken, 1);
    assert.equal(report.stillBrokenByMe, true);
    assert.equal(report.status, 'fixed');
    assert.deepEqual(report.history, fixed.history);
  }
  assert.deepEqual((await readJson(dbFile)).notifications, seeded.notifications);
  const tracking = await get('/reports/' + code).expect(200);
  assert.equal(tracking.body.report.stillBroken, 1);
  assert.equal('stillBrokenByMe' in tracking.body.report, false);
  const other = await get('/reports/' + code).set('Cookie', second).expect(200);
  assert.equal(other.body.report.stillBrokenByMe, false);
  const { body: { report } } = await stillBroken(second, code).expect(200);
  assert.equal(report.status, 'open');
  assert.equal(report.history.length, fixed.history.length + 1);
  assert.equal(report.stillBroken, 0);
  const { notifications, reports } = await readJson(dbFile);
  const reopened = reports.find(item => item.code === code);
  assert.deepEqual(reopened.stillBrokenIds, []);
  assert.equal('fixedAt' in reopened, false);
  const added = notifications.filter(item => item.status === 'open');
  assert.deepEqual(added.map(item => item.userId).sort(), [admin.id, resident.id].sort());
  await get('/notifications').set('Cookie', second).expect(200, { notifications: [], unread: 0 });
});

test('older databases start empty and an admin status change clears pending votes', async () => {
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id);
  const old = { ...fixed };
  delete old.stillBrokenIds;
  await replaceDatabase(dbFile, { users: seeded.users, reports: [old] });
  const session = cookie(await login(otherResident));
  const staff = cookie(await login(admin));
  await get('/notifications').set('Cookie', session).expect(200, { notifications: [], unread: 0 });
  await markRead(session).expect(200, { unread: 0 });
  const tracking = await get('/reports/' + old.code).set('Cookie', session).expect(200);
  assert.equal(tracking.body.report.stillBroken, 0);
  assert.equal(tracking.body.report.stillBrokenByMe, false);
  await stillBroken(session, old.code).expect(200);
  assert.deepEqual((await readJson(dbFile)).reports[0].stillBrokenIds, [otherResident.id]);
  const change = { status: 'in_progress', note: 'Crew assigned' };
  const updated = await patchReport(staff, old.code, change).expect(200);
  assert.equal(updated.body.report.stillBroken, 0);
  const data = await readJson(dbFile);
  assert.deepEqual(data.reports[0].stillBrokenIds, []);
  assert.deepEqual(data.notifications.map(item => item.userId), [resident.id]);
});
