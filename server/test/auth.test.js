import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { DEMO_ACCOUNTS, setupTestServer, signIn, validIssue, validLocation } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

beforeEach(() => server.resetDatabase());
after(() => server.cleanup());

const newResident = { name: 'Lejla Kovač', email: 'Lejla@Example.com ', password: 'long-enough-1' };

async function firstOpenIssue() {
  const res = await api.get('/api/issues?status=open');
  return res.body[0];
}

describe('POST /api/auth/register', () => {
  it('creates a resident, stores the email lower-case and signs them in', async () => {
    const res = await api.post('/api/auth/register').send(newResident).expect(201);
    assert.match(res.body.token, /^[0-9a-f]{64}$/);
    assert.deepEqual(Object.keys(res.body.user).sort(), ['email', 'id', 'municipality', 'name', 'role']);
    assert.equal(res.body.user.email, 'lejla@example.com');
    assert.equal(res.body.user.role, 'resident');
    assert.equal(res.body.user.municipality, null);

    const me = await api.get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`).expect(200);
    assert.equal(me.body.user.name, 'Lejla Kovač');
  });

  it('ignores a role sent by the client: new accounts are always residents', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ ...newResident, role: 'staff' })
      .expect(201);
    assert.equal(res.body.user.role, 'resident');
  });

  it('returns 409 when the email is already used (any letter case)', async () => {
    await api.post('/api/auth/register').send(newResident).expect(201);
    const res = await api
      .post('/api/auth/register')
      .send({ ...newResident, email: 'LEJLA@example.com' })
      .expect(409);
    assert.equal(res.body.error, 'An account with this email already exists');
  });

  it('returns 400 with a message per invalid field', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'L', email: 'not-an-email', password: 'short' })
      .expect(400);
    assert.equal(res.body.error, 'Validation failed');
    assert.deepEqual(Object.keys(res.body.details).sort(), ['email', 'name', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  it('signs in a demo account', async () => {
    const { email, password, name } = DEMO_ACCOUNTS.staff;
    const res = await api.post('/api/auth/login').send({ email, password }).expect(200);
    assert.match(res.body.token, /^[0-9a-f]{64}$/);
    assert.equal(res.body.user.name, name);
    assert.equal(res.body.user.role, 'staff');
    assert.equal(res.body.user.municipality, 'Centar municipality');
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const wrongPassword = await api
      .post('/api/auth/login')
      .send({ email: DEMO_ACCOUNTS.staff.email, password: 'not-the-password' })
      .expect(401);
    const unknownEmail = await api
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever-123' })
      .expect(401);
    assert.equal(wrongPassword.body.error, 'Wrong email or password');
    assert.deepEqual(unknownEmail.body, wrongPassword.body);
  });
});

describe('GET /api/auth/me and POST /api/auth/logout', () => {
  it('returns 401 without a token or with an unknown one', async () => {
    await api.get('/api/auth/me').expect(401);
    const res = await api.get('/api/auth/me').set('Authorization', 'Bearer 1234').expect(401);
    assert.equal(res.body.error, 'Please sign in');
  });

  it('logout makes the token stop working', async () => {
    const auth = await signIn(api, 'resident');
    await api.get('/api/auth/me').set('Authorization', auth).expect(200);
    await api.post('/api/auth/logout').set('Authorization', auth).expect(204);
    await api.get('/api/auth/me').set('Authorization', auth).expect(401);
  });
});

describe('staff-only actions', () => {
  it('anonymous visitors get 401 and residents 403 on status change and delete', async () => {
    const issue = await firstOpenIssue();
    const resident = await signIn(api, 'resident');

    await api.patch(`/api/issues/${issue.id}/status`).send({ status: 'resolved' }).expect(401);
    await api.delete(`/api/issues/${issue.id}`).expect(401);

    const forbidden = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', resident)
      .send({ status: 'resolved' })
      .expect(403);
    assert.equal(forbidden.body.error, 'City staff only');
    await api.delete(`/api/issues/${issue.id}`).set('Authorization', resident).expect(403);
  });

  it('staff can change the status and the history step names them', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', await signIn(api, 'staff'))
      .send({ status: 'in_progress', note: 'Crew sent' })
      .expect(200);
    assert.equal(res.body.history.at(-1).by, DEMO_ACCOUNTS.staff.name);
  });
});

describe('reports by signed-in residents', () => {
  it('links the report to the account and lists it under /api/issues/mine', async () => {
    // A brand-new resident has no reports yet, so "mine" contains exactly the new one.
    const { body } = await api.post('/api/auth/register').send(newResident).expect(201);
    const auth = `Bearer ${body.token}`;

    const created = await api.post('/api/issues').set('Authorization', auth).send(validIssue).expect(201);
    assert.equal(created.body.reporterName, 'Lejla Kovač'); // empty name field -> the account name

    const mine = await api.get('/api/issues/mine').set('Authorization', auth).expect(200);
    assert.deepEqual(mine.body.map((issue) => issue.id), [created.body.id]);
  });

  it('keeps the name typed in the form, and anonymous reports stay "Anonymous"', async () => {
    const auth = await signIn(api, 'resident');
    const named = await api
      .post('/api/issues')
      .set('Authorization', auth)
      .send({ ...validIssue, reporterName: 'E. from Bistrik' })
      .expect(201);
    assert.equal(named.body.reporterName, 'E. from Bistrik');

    const anonymous = await api.post('/api/issues').send(validIssue).expect(201);
    assert.equal(anonymous.body.reporterName, 'Anonymous');
  });

  it("returns the seed resident's reports, newest first", async () => {
    const mine = await api
      .get('/api/issues/mine')
      .set('Authorization', await signIn(api, 'resident'))
      .expect(200);
    assert.ok(mine.body.length >= 2);
    assert.ok(mine.body.every((issue) => issue.reporterName === 'Emir'));
    const dates = mine.body.map((issue) => issue.createdAt);
    assert.deepEqual(dates, [...dates].sort().reverse());
  });

  it('returns 401 for /api/issues/mine without signing in', async () => {
    const res = await api.get('/api/issues/mine').expect(401);
    assert.equal(res.body.error, 'Please sign in');
  });
});

describe('privacy', () => {
  it('never sends userId or passwordHash in any response or export', async () => {
    const resident = await signIn(api, 'resident');
    const staff = await signIn(api, 'staff');
    // A new open report with a pin, owned by the resident, so it also shows up in "nearby".
    const created = await api
      .post('/api/issues')
      .set('Authorization', resident)
      .send({ ...validIssue, location: validLocation })
      .expect(201);
    const id = created.body.id;
    const { lat, lng } = validLocation;

    const responses = [
      created,
      await api.get('/api/issues/mine').set('Authorization', resident),
      await api.get('/api/issues'),
      await api.get(`/api/issues/nearby?lat=${lat}&lng=${lng}`),
      await api.get(`/api/issues/${id}`),
      await api.get(`/api/issues/track/${created.body.trackingCode}`),
      await api.get('/api/auth/me').set('Authorization', resident),
      await api.post('/api/auth/login').send(DEMO_ACCOUNTS.resident),
      await api.post('/api/auth/register').send(newResident),
      await api.patch(`/api/issues/${id}/status`).set('Authorization', staff).send({ status: 'in_progress' }),
      await api.get('/api/export.json'),
      await api.get('/api/export.csv'),
    ];

    for (const res of responses) {
      assert.ok(res.status < 400, `${res.req.path} answered ${res.status}`);
      assert.doesNotMatch(res.text, /userId|passwordHash/, res.req.path);
    }
  });
});
