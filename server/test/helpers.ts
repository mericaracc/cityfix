import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach } from 'node:test';
import request from 'supertest';
import { readSeed, replaceDatabase, seedDatabase } from '../scripts/seed.ts';
import { createApp } from '../src/app.ts';
import type { Snapshot, StoredReport } from '../src/types.ts';
import { snapshot } from './database.ts';

export { snapshot };

const { users } = await readSeed();
export const resident = users.find(user => user.email === 'amra@example.com')!;
export const otherResident = users.find(user => user.role === 'resident' && user.id !== resident.id)!;
export const admin = users.find(user => user.role === 'admin')!;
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
export const uploadsDir = join(directory, 'uploads');
export let seeded: Snapshot;
export let app: ReturnType<typeof createApp>;

export function restartApp() {
  app = createApp({ uploadsDir });
}

before(async () => {
  process.env.NODE_ENV = 'test';
  // Tests sign in with the demo staff password from seed.json.
  delete process.env.CITYFIX_ADMIN_PASSWORD;
  // Do the expensive password hashing only once per test file.
  await seedDatabase(uploadsDir);
  seeded = snapshot();
});

export function resetDatabase(data: Snapshot = seeded) {
  return replaceDatabase(data);
}

beforeEach(async () => {
  await resetDatabase();
  await rm(uploadsDir, { recursive: true, force: true });
  restartApp();
});

after(() => rm(directory, { recursive: true, force: true }));

export function englishHistory(report: StoredReport) {
  return report.history.map(({ status, at, note }) => ({ status, at, note }));
}

function checkResponse(res: request.Response) {
  assert.doesNotMatch(res.text, /"(passwordHash|password|salt|authorId|supporterIds|stillBrokenIds|userId|fixedAt|requestId|translations|titleBs|descriptionBs|noteBs|byId|byName|byRole|_count)"\s*:/);
  if (res.status >= 400) {
    assert.deepEqual(Object.keys(res.body), ['error']);
    assert.equal(typeof res.body.error, 'string');
    assert.ok(res.body.error.length > 0);
  }
}

type Session = string | null;
type Method = 'get' | 'post' | 'patch' | 'delete';
type Credentials = { email: string; password: string; role?: string };

export function apiRequest(method: Method, path: string, session?: Session) {
  const req = request(app)[method]('/api' + path);
  if (session) req.set('Cookie', session);
  return req.expect(checkResponse);
}

export function get(path: string, session?: Session) {
  return apiRequest('get', path, session);
}

export function postAuth(path: string, body?: object | string, session?: Session) {
  return apiRequest('post', '/auth/' + path, session).send(body);
}

export function login({ email, password, role }: Credentials, portal = role) {
  return postAuth('login', { email, password, portal });
}

export function cookie(res: request.Response): string {
  return res.headers['set-cookie'][0].split(';')[0];
}

export function createReport(session?: Session, changes: object = {}) {
  return apiRequest('post', '/reports', session).send({ ...problem, ...changes });
}

export function supportReport(session: Session, code: string, method: 'post' | 'delete' = 'post') {
  return apiRequest(method, '/reports/' + code + '/support', session);
}

export function patchReport(session: Session, code: string, body: object) {
  return apiRequest('patch', '/admin/reports/' + code, session).send(body);
}

export function reportForm(session: Session, changes: object = {}) {
  return apiRequest('post', '/reports', session).field({ ...problem, ...changes });
}

export function repairForm(session: Session, code: string, changes: object = {}) {
  const withExif = Buffer.concat([webp, Buffer.from('EXIF\x0e\0\0\0Exif\0\0GPS Sara')]);
  withExif.writeUInt32LE(withExif.length - 8, 4);
  return apiRequest('patch', '/admin/reports/' + code, session)
    .field({ status: 'fixed', note: 'Repaired', ...changes })
    .attach('afterPhoto', withExif, 'repair.webp');
}

export function removeReport(session: Session, code: string) {
  return apiRequest('delete', '/admin/reports/' + code, session);
}

export function markRead(session?: Session) {
  return apiRequest('post', '/notifications/read', session);
}

export function stillBroken(session: Session, code: string) {
  return apiRequest('post', '/reports/' + code + '/still-broken', session);
}
