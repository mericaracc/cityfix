import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import request from 'supertest';
import { seedDatabase } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { readJson, replaceDatabase, seedFile } from '../src/store.js';

const { users } = await readJson(seedFile);
const resident = users.find(user => user.email === 'amra@example.com');
const admin = users.find(user => user.role === 'admin');
const registration = { name: 'Sara Alić', email: 'sara@example.com', password: 'Testing123' };
const directory = await mkdtemp(join(tmpdir(), 'cityfix-'));
const dbFile = join(directory, 'test.json');
let seeded;
let app;

before(async () => {
  process.env.NODE_ENV = 'test';
  await seedDatabase(dbFile);
  seeded = await readJson(dbFile);
});

beforeEach(async () => {
  await replaceDatabase(dbFile, seeded);
  app = createApp({ dbFile });
});

after(() => rm(directory, { recursive: true, force: true }));

function checkResponse(res) {
  assert.doesNotMatch(res.text, /"(passwordHash|password|salt)"\s*:/);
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
    app = createApp({ dbFile });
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
    'lat', 'lng', 'supporters', 'createdAt',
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
