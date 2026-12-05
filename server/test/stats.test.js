import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { CATEGORIES, STATUSES } from '../src/constants.js';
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
    assert.ok(topDistricts.every((entry) => typeof entry.district === 'string' && entry.count > 0));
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
      assert.doesNotThrow(() => parseIssueInput(issue), issue.title);
      assert.equal(issue.history.at(-1).status, issue.status);
    }
  });
});
