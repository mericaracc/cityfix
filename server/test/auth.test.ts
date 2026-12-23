import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLimiter } from '../src/auth/limiter.ts';
import {
  admin, cookie, snapshot, get, login, postAuth, registration, resident, restartApp, seeded,
} from './helpers.ts';

test('health check returns JSON', async () => {
  await get('/health').expect(200, { ok: true });
});

test('seed stores salted hashes and unique, recent Sarajevo reports', async () => {
  const accounts = seeded.users.filter(user => !user.id.startsWith('seed-'));
  const supporters = seeded.users.filter(user => user.id.startsWith('seed-'));
  assert.equal(supporters.length, 51);
  for (const user of supporters) {
    assert.equal(user.name, 'Sarajevo resident ' + user.id.slice(5));
    assert.equal(user.email, user.id + '@cityfix.invalid');
    assert.equal(user.role, 'resident');
    assert.equal(user.passwordHash, '!');
    assert.equal(user.salt, '');
  }
  await login({ ...resident, email: supporters[0].email }).expect(401, { error: 'Email or password is incorrect' });
  assert.equal(accounts.length, 3);
  assert.equal(new Set(accounts.map(user => user.salt)).size, 3);
  for (const user of accounts) {
    assert.equal('password' in user, false);
    assert.match(user.passwordHash, /^[a-f0-9]{128}$/);
  }
  assert.equal(new Set(seeded.reports.map(report => report.code)).size, 16);
  assert.equal(new Set(seeded.reports.map(report => report.neighborhood)).size, 10);
  for (const report of seeded.reports) {
    if (report.code !== 'CF-3CYQ9B') {
      assert.equal(report.photo, null);
      assert.equal(report.afterPhoto, null);
    }
    assert.match(report.code, /^CF-[A-Z0-9]{6}$/);
    assert.ok(report.lat >= 43.82 && report.lat <= 43.88);
    assert.ok(report.lng >= 18.30 && report.lng <= 18.45);
    const age = Date.now() - Date.parse(report.createdAt);
    assert.ok(age >= 0 && age < 60 * 86400000);
    if (report.status === 'fixed') {
      assert.ok(report.fixedAt);
      assert.ok(Date.parse(report.fixedAt) > Date.parse(report.createdAt));
      assert.ok(Date.parse(report.fixedAt) <= Date.now());
    }
  }
});

test('registration normalizes email, ignores role escalation and signs in a resident', async () => {
  const res = await postAuth('register', {
    ...registration, email: ' Sara@Example.COM ', role: 'admin',
  }).expect(201);
  const { user } = res.body;
  assert.ok(user.id);
  assert.ok(Math.abs(Date.parse(user.createdAt) - Date.now()) < 5000);
  assert.deepEqual(user, {
    id: user.id, name: registration.name, email: registration.email, role: 'resident', createdAt: user.createdAt,
  });
  await get('/auth/me', cookie(res)).expect(200, { user });
  await login(registration, 'resident').expect(200, { user });
});

test('duplicate email is rejected regardless of case', async () => {
  await postAuth('register', { ...registration, email: resident.email.toUpperCase() }).expect(409);
});

test('racing registrations cannot duplicate an email or lose a different user', async () => {
  const results = await Promise.all([
    postAuth('register', registration),
    postAuth('register', registration),
    postAuth('register', { ...registration, email: 'lana@example.com' }),
  ]);
  assert.deepEqual(results.map(res => res.status).sort(), [201, 201, 409]);
  const data = snapshot();
  assert.equal(data.users.length, seeded.users.length + 2);
  assert.equal(new Set(data.users.map(user => user.email)).size, seeded.users.length + 2);
});

test('registration rejects weak or oversized passwords', async () => {
  for (const password of ['abc1234', 'noDigits', '12345678', 'a'.repeat(72) + '1', null]) {
    await postAuth('register', { ...registration, password }).expect(400);
  }
});

test('registration rejects invalid names and email addresses', async () => {
  for (const name of [' A ', 'B'.repeat(61), 42]) {
    await postAuth('register', { ...registration, name }).expect(400);
  }
  await postAuth('register', { ...registration, email: 'bad-address' }).expect(400);
  await postAuth('register', { ...registration, name: 'Yunus Dumbass' })
    .expect(400, { error: 'Choose a name without offensive words' });
});

test('resident login returns only public fields and an eight-hour session cookie', async () => {
  const { id, name, email, role, createdAt } = seeded.users.find(user => user.id === resident.id)!;
  const res = await login(resident).expect(200, { user: { id, name, email, role, createdAt } });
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
    restartApp();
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
  await postAuth('login', {}).expect(400);
  await login(resident, 'staff').expect(400);
});

test('residents cannot use the admin portal', async () => {
  await login(resident, 'admin').expect(403, { error: 'This account cannot sign in here' });
});

test('admins cannot use the resident portal', async () => {
  await login(admin, 'resident').expect(403, { error: 'This account cannot sign in here' });
});

test('five failures block that email from this network across portals until the 15-minute window ends', async t => {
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
  await get('/auth/me', 'cf_session=unknown').expect(200, { user: null });
  const res = await login(resident).expect(200);
  await get('/auth/me', cookie(res)).expect(200, res.body);
});

test('sessions expire after eight hours even when a client replays the cookie', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const res = await login(resident).expect(200);
  t.mock.timers.tick(8 * 60 * 60 * 1000);
  await get('/auth/me', cookie(res)).expect(200, { user: null });
});

test('logout clears the cookie and invalidates the server session', async () => {
  const session = cookie(await login(resident));
  const res = await postAuth('logout', undefined, session).expect(204);
  assert.match(res.headers['set-cookie'][0], /^cf_session=;/);
  await get('/auth/me', session).expect(200, { user: null });
  await postAuth('logout').expect(204);
});

test('malformed requests and unknown endpoints return JSON errors', async () => {
  await postAuth('login', '{').type('json').expect(400);
  await get('/missing').expect(404);
});

test('overlong emails are rejected before they reach the failed-attempt counter', async () => {
  const email = 'a'.repeat(300) + '@example.com';
  await postAuth('login', { email, password: 'Whatever123', portal: 'resident' })
    .expect(400, { error: 'Email or password is too long' });
  await postAuth('register', { name: 'Long Email', email, password: 'Whatever123' })
    .expect(400, { error: 'Enter a valid email address' });
});

test('a lockout belongs to one network, so an attacker cannot lock the owner out', () => {
  // The route counts failures under `${ip}|${email}`; here two networks share one email.
  const failed = createLimiter({ max: 5, windowMs: 1000 });
  for (let i = 0; i < 5; i++) failed.record('203.0.113.9|amra@example.com');
  assert.equal(failed.blocked('203.0.113.9|amra@example.com'), true);
  assert.equal(failed.blocked('198.51.100.4|amra@example.com'), false);
});

test('twenty failures from one network block it for every email', async () => {
  for (let i = 0; i < 20; i++) {
    await login({ ...resident, email: `guess${i}@example.com`, password: 'wrong' }).expect(401);
  }
  await login(resident).expect(429);
});

test('one network can create three accounts an hour', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  await postAuth('register', { ...registration, email: 'one@example.com' }).expect(201);
  // A failed attempt (duplicate email) does not use up the allowance.
  await postAuth('register', { ...registration, email: 'one@example.com' }).expect(409);
  for (const name of ['two', 'three']) {
    await postAuth('register', { ...registration, email: name + '@example.com' }).expect(201);
  }
  await postAuth('register', { ...registration, email: 'four@example.com' })
    .expect(429, { error: 'Too many new accounts from this network. Please try again later' });
  t.mock.timers.tick(60 * 60 * 1000);
  await postAuth('register', { ...registration, email: 'four@example.com' }).expect(201);
});
