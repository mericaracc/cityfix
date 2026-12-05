import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { CATEGORIES, DISTRICT_IDS, STATUSES } from '../src/constants.js';
import { parseIssueInput } from '../src/validation.js';
import { setupTestServer } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

after(() => server.cleanup());

describe('GET /api/stats', () => {
  it('returns totals, counts per status and category, rate and top districts', async () => {
    const res = await api.get('/api/stats').expect(200);
    const { total, byStatus, byCategory, resolutionRate, topDistricts } = res.body;

    assert.deepEqual(Object.keys(byStatus), STATUSES);
    assert.deepEqual(Object.keys(byCategory), CATEGORIES);
    const sum = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);
    assert.equal(sum(byStatus), total);
    assert.equal(sum(byCategory), total);
    assert.equal(resolutionRate, byStatus.resolved / total);
    assert.ok(topDistricts.length <= 5);
    // Districts stay ids; the client turns them into labels.
    assert.ok(topDistricts.every((entry) => DISTRICT_IDS.includes(entry.district) && entry.count > 0));
  });
});

describe('other routes', () => {
  it('GET /api/health answers ok', async () => {
    const res = await api.get('/api/health').expect(200);
    assert.deepEqual(res.body, { ok: true });
  });

  it('unknown API routes return a JSON 404', async () => {
    const res = await api.get('/api/nothing-here').expect(404);
    assert.deepEqual(res.body, { error: 'Not found' });
  });

  it('malformed JSON returns 400, not 500', async () => {
    await api.post('/api/issues').set('Content-Type', 'application/json').send('{"title":').expect(400);
  });
});

describe('seed data', () => {
  it('every seeded issue passes the same validation as a new report', async () => {
    const seed = JSON.parse(await readFile(new URL('../data/seed.json', import.meta.url), 'utf8'));
    const codes = new Set(seed.map((issue) => issue.trackingCode));
    assert.equal(codes.size, seed.length);
    for (const issue of seed) {
      // parseIssueInput also validates the pin and returns it, so compare it too.
      assert.deepEqual(parseIssueInput(issue).location, issue.location, issue.title);
      assert.equal(issue.history.at(-1).status, issue.status);
    }
  });

  it('shifts seed dates so the newest event is two hours before now, keeping the gaps', async () => {
    // Imported here, after setupTestServer, so store.js uses the temporary test database.
    const { shiftSeedDates } = await import('../src/store.js');
    const seed = JSON.parse(await readFile(new URL('../data/seed.json', import.meta.url), 'utf8'));
    const now = Date.parse('2027-01-10T12:00:00.000Z');
    const shifted = shiftSeedDates(seed, now);

    const newest = Math.max(...shifted.map((issue) => Date.parse(issue.updatedAt)));
    assert.equal(newest, now - 2 * 60 * 60 * 1000);

    const gapBefore = Date.parse(seed[0].updatedAt) - Date.parse(seed[0].createdAt);
    const gapAfter = Date.parse(shifted[0].updatedAt) - Date.parse(shifted[0].createdAt);
    assert.equal(gapAfter, gapBefore);
    assert.equal(shifted[0].history[0].at, shifted[0].createdAt);
  });
});
