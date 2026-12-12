import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach } from 'node:test';
import request from 'supertest';
import { seedDatabase } from '../scripts/seed.js';
import { createApp } from '../src/app.js';
import { readJson, replaceDatabase, seedFile } from '../src/store.js';

const { users } = await readJson(seedFile);
export const resident = users.find(user => user.email === 'amra@example.com');
export const otherResident = users.find(user => user.role === 'resident' && user.id !== resident.id);
export const admin = users.find(user => user.role === 'admin');
export const registration = { name: 'Sara Alić', email: 'sara@example.com', password: 'Testing123' };

export const problem = {
  title: 'Loose paving stones',
  description: 'The stones wobble near the fountain.',
  category: 'accessibility',
  lat: 43.8596,
  lng: 18.431,
};

// Tiny black squares. Each serves as the expected file after cleanup.
export const jpeg = Buffer.from(
  '/9j/4AAQSkZJRgABAgAAAQABAAD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJ' +
  'CQgICAgJCQoKCgwMCwsODg4RERT/xABLAAEBAAAAAAAAAAAAAAAAAAAACAEBAAAAAAAAAAAAAAAAAAAAABABAAAAAAAA' +
  'AAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIAAgACAMBIgACEQADEQD/2gAMAwEAAhEDEQA/AJ/AB//Z', 'base64');
export const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAACXBIWXMAAAABAAAAAQBPJcTW' +
  'AAAAD0lEQVR4nGNkwAFYhpYEAAyAAB70sjDxAAAAAElFTkSuQmCC', 'base64');
export const webp = Buffer.from('UklGRhoAAABXRUJQVlA4TA4AAAAvB8ABAAcQEf0PRET/Aw==', 'base64');

// Node runs each test file in its own process, with its own temporary directory.
const directory = await mkdtemp(join(tmpdir(), 'cityfix-'));
export const dbFile = join(directory, 'test.json');
export const uploadsDir = join(directory, 'uploads');
export let seeded;
export let app;

export function restartApp() {
  app = createApp({ dbFile, uploadsDir });
}

before(async () => {
  process.env.NODE_ENV = 'test';
  // Tests sign in with the demo staff password from seed.json.
  delete process.env.CITYFIX_ADMIN_PASSWORD;
  await seedDatabase(dbFile, uploadsDir);
  seeded = await readJson(dbFile);
});

beforeEach(async () => {
  await replaceDatabase(dbFile, seeded);
  await rm(uploadsDir, { recursive: true, force: true });
  restartApp();
});

after(() => rm(directory, { recursive: true, force: true }));

export function englishHistory(report) {
  return report.history.map(({ status, at, note }) => ({ status, at, note }));
}

function checkResponse(res) {
  assert.doesNotMatch(res.text, /"(passwordHash|password|salt|authorId|supporterIds|stillBrokenIds|userId|fixedAt|requestId|translations)"\s*:/);
  if (res.status >= 400) {
    assert.deepEqual(Object.keys(res.body), ['error']);
    assert.equal(typeof res.body.error, 'string');
    assert.ok(res.body.error.length > 0);
  }
}

function apiRequest(method, path, session) {
  const req = request(app)[method]('/api' + path);
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

export function get(path, session) {
  return apiRequest('get', path, session);
}

export function postAuth(path, body, session) {
  return apiRequest('post', '/auth/' + path, session).send(body);
}

export function login({ email, password, role }, portal = role) {
  return postAuth('login', { email, password, portal });
}

export function cookie(res) {
  return res.headers['set-cookie'][0].split(';')[0];
}

export function createReport(session, changes = {}) {
  return apiRequest('post', '/reports', session).send({ ...problem, ...changes });
}

export function supportReport(session, code, method = 'post') {
  return apiRequest(method, '/reports/' + code + '/support', session);
}

export function patchReport(session, code, body) {
  return apiRequest('patch', '/admin/reports/' + code, session).send(body);
}

export function reportForm(session, changes = {}) {
  return apiRequest('post', '/reports', session).field({ ...problem, ...changes });
}

export function repairForm(session, code, changes = {}) {
  const withExif = Buffer.concat([webp, Buffer.from('EXIF\x0e\0\0\0Exif\0\0GPS Sara')]);
  withExif.writeUInt32LE(withExif.length - 8, 4);
  return apiRequest('patch', '/admin/reports/' + code, session)
    .field({ status: 'fixed', note: 'Repaired', ...changes })
    .attach('afterPhoto', withExif, 'repair.webp');
}

export function markRead(session) {
  return apiRequest('post', '/notifications/read', session);
}

export function stillBroken(session, code) {
  return apiRequest('post', '/reports/' + code + '/still-broken', session);
}
