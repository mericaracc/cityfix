import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { setupTestServer, validIssue } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

beforeEach(() => server.resetDatabase());
after(() => server.cleanup());

// Seeded "Missing curb ramp at Marijin Dvor crossing" (open) is exactly here.
const marijinDvor = { lat: 43.8574, lng: 18.4105 };
// The old town has open, in-progress, resolved and rejected reports within a few hundred metres.
const bascarsija = { lat: 43.8596, lng: 18.4305 };

describe('GET /api/issues/nearby', () => {
  it('returns 400 when lat or lng is missing or not a number', async () => {
    const missing = await api.get('/api/issues/nearby').expect(400);
    assert.ok(missing.body.details.location);
    await api.get('/api/issues/nearby?lat=43.85').expect(400);
    const invalid = await api.get('/api/issues/nearby?lat=abc&lng=18.41').expect(400);
    assert.ok(invalid.body.details.location);
  });

  it('returns 400 for a point outside Sarajevo', async () => {
    const res = await api.get('/api/issues/nearby?lat=44.8&lng=20.45').expect(400);
    assert.ok(res.body.details.location);
  });

  it('returns 400 for a radius outside 10..1000 metres', async () => {
    for (const radius of ['5', '1001', 'far']) {
      const res = await api.get('/api/issues/nearby').query({ ...marijinDvor, radius }).expect(400);
      assert.ok(res.body.details.radius);
    }
    await api.get('/api/issues/nearby').query({ ...marijinDvor, radius: 10 }).expect(200);
    await api.get('/api/issues/nearby').query({ ...marijinDvor, radius: 1000 }).expect(200);
  });

  it('finds the report at the pin with a whole-metre distance field', async () => {
    const res = await api.get('/api/issues/nearby').query(marijinDvor).expect(200);
    assert.equal(res.body[0].title, 'Missing curb ramp at Marijin Dvor crossing');
    assert.equal(res.body[0].distance, 0);
    for (const issue of res.body) {
      assert.ok(Number.isInteger(issue.distance));
      assert.ok(issue.distance <= 150); // default radius
    }
  });

  it('only returns open and in-progress reports, nearest first', async () => {
    const res = await api.get('/api/issues/nearby').query({ ...bascarsija, radius: 1000 }).expect(200);
    assert.ok(res.body.length >= 2);
    assert.ok(res.body.every((issue) => issue.status === 'open' || issue.status === 'in_progress'));
    const distances = res.body.map((issue) => issue.distance);
    assert.deepEqual(distances, [...distances].sort((a, b) => a - b));

    // The resolved and rejected reports on the same square are left out.
    const all = await api.get('/api/issues').expect(200);
    const closedHere = all.body.filter((issue) => issue.location && ['resolved', 'rejected'].includes(issue.status));
    const nearbyIds = res.body.map((issue) => issue.id);
    assert.ok(closedHere.every((issue) => !nearbyIds.includes(issue.id)));
  });

  it('returns at most 5 reports', async () => {
    for (let i = 0; i < 6; i += 1) {
      await api.post('/api/issues').field({ ...validIssue, lat: '43.8700', lng: '18.4000' }).expect(201);
    }
    const res = await api.get('/api/issues/nearby').query({ lat: 43.87, lng: 18.4, radius: 10 }).expect(200);
    assert.equal(res.body.length, 5);
  });
});
