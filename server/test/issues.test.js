import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { setupTestServer, validIssue, validLocation } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

beforeEach(() => server.resetDatabase());
after(() => server.cleanup());

describe('GET /api/issues', () => {
  it('returns all seeded issues, newest first by default', async () => {
    const res = await api.get('/api/issues').expect(200);
    assert.ok(res.body.length >= 15);
    const dates = res.body.map((issue) => issue.createdAt);
    assert.deepEqual(dates, [...dates].sort().reverse());
  });

  it('filters by category and status', async () => {
    const res = await api.get('/api/issues?category=road&status=resolved').expect(200);
    assert.ok(res.body.length > 0);
    for (const issue of res.body) {
      assert.equal(issue.category, 'road');
      assert.equal(issue.status, 'resolved');
    }
  });

  it('filters by exact district id', async () => {
    const res = await api.get('/api/issues?district=stari-grad').expect(200);
    assert.ok(res.body.length > 0);
    assert.ok(res.body.every((issue) => issue.district === 'stari-grad'));
  });

  it('search matches the district label, not only the id', async () => {
    const res = await api.get('/api/issues?q=Ilid%C5%BEa').expect(200);
    assert.ok(res.body.length > 0);
    assert.ok(res.body.every((issue) => issue.district === 'ilidza' || /ilidža/i.test(issue.title + issue.description + issue.address)));
  });

  it('rejects an unknown district id but ignores an empty one', async () => {
    const res = await api.get('/api/issues?district=Stari%20Grad').expect(400);
    assert.ok(res.body.details.district);

    const all = await api.get('/api/issues').expect(200);
    const emptyFilter = await api.get('/api/issues?district=').expect(200);
    assert.equal(emptyFilter.body.length, all.body.length);
  });

  it('filters by search text, ignoring case', async () => {
    const bySearch = await api.get('/api/issues?q=POTHOLE').expect(200);
    assert.ok(bySearch.body.length > 0);
    assert.ok(bySearch.body.every((issue) => JSON.stringify(issue).toLowerCase().includes('pothole')));
  });

  it('sorts by oldest and by upvotes', async () => {
    const oldest = await api.get('/api/issues?sort=oldest').expect(200);
    const dates = oldest.body.map((issue) => issue.createdAt);
    assert.deepEqual(dates, [...dates].sort());

    const popular = await api.get('/api/issues?sort=upvotes').expect(200);
    const votes = popular.body.map((issue) => issue.upvotes);
    assert.deepEqual(votes, [...votes].sort((a, b) => b - a));
  });

  it('rejects an unknown filter value with 400', async () => {
    const res = await api.get('/api/issues?category=volcano&sort=random').expect(400);
    assert.equal(res.body.error, 'Validation failed');
    assert.ok(res.body.details.category);
    assert.ok(res.body.details.sort);
  });
});

describe('GET /api/issues/:id and /track/:code', () => {
  it('returns one issue by id, or 404', async () => {
    const [first] = (await api.get('/api/issues')).body;
    const res = await api.get(`/api/issues/${first.id}`).expect(200);
    assert.equal(res.body.id, first.id);

    await api.get('/api/issues/does-not-exist').expect(404);
  });

  it('finds an issue by tracking code, ignoring case and spaces', async () => {
    const [first] = (await api.get('/api/issues')).body;
    const res = await api.get(`/api/issues/track/%20${first.trackingCode.toLowerCase()}`).expect(200);
    assert.equal(res.body.id, first.id);

    await api.get('/api/issues/track/CF-000000').expect(404);
  });
});

describe('POST /api/issues', () => {
  it('creates an open issue with a tracking code and trimmed fields', async () => {
    const res = await api
      .post('/api/issues')
      .send({ ...validIssue, title: '  Broken bench in the park  ' })
      .expect(201);

    assert.equal(res.body.title, 'Broken bench in the park');
    assert.match(res.body.trackingCode, /^CF-[A-Z0-9]{6}$/);
    assert.equal(res.body.status, 'open');
    assert.equal(res.body.upvotes, 0);
    assert.equal(res.body.reporterName, 'Anonymous');
    assert.equal(res.body.photoUrl, null);
    assert.equal(res.body.history.length, 1);
    assert.deepEqual(res.body.comments, []);

    await api.get(`/api/issues/${res.body.id}`).expect(200);
  });

  it('returns 400 with a message for every invalid field', async () => {
    const res = await api
      .post('/api/issues')
      .send({ title: 'Hi', description: '', category: 'volcano', district: 'Riverside' })
      .expect(400);

    assert.equal(res.body.error, 'Validation failed');
    assert.deepEqual(Object.keys(res.body.details).sort(), [
      'address',
      'category',
      'description',
      'district',
      'title',
    ]);
  });

  it('accepts multipart form data with a photo', async () => {
    const res = await api
      .post('/api/issues')
      .field(validIssue)
      .attach('photo', Buffer.from('fake image bytes'), { filename: 'bench.png', contentType: 'image/png' })
      .expect(201);

    assert.match(res.body.photoUrl, /^\/uploads\/.+\.png$/);
    await api.get(res.body.photoUrl).expect(200);
  });

  it('rejects a photo that is not an image', async () => {
    const res = await api
      .post('/api/issues')
      .field(validIssue)
      .attach('photo', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' })
      .expect(400);

    assert.ok(res.body.details.photo);
  });

  it('rejects a photo larger than 3 MB', async () => {
    const tooBig = Buffer.alloc(3 * 1024 * 1024 + 1);
    const res = await api
      .post('/api/issues')
      .field(validIssue)
      .attach('photo', tooBig, { filename: 'huge.jpg', contentType: 'image/jpeg' })
      .expect(400);

    assert.match(res.body.details.photo, /3 MB/);
  });
});

describe('POST /api/issues with a map pin', () => {
  it('stores location as null when no pin is sent', async () => {
    const res = await api.post('/api/issues').send(validIssue).expect(201);
    assert.equal(res.body.location, null);
  });

  it('accepts a JSON location object', async () => {
    const res = await api
      .post('/api/issues')
      .send({ ...validIssue, location: validLocation })
      .expect(201);
    assert.deepEqual(res.body.location, validLocation);
  });

  it('accepts lat and lng as multipart text fields and stores numbers', async () => {
    const res = await api
      .post('/api/issues')
      .field({ ...validIssue, lat: String(validLocation.lat), lng: String(validLocation.lng) })
      .expect(201);
    assert.deepEqual(res.body.location, validLocation);
  });

  it('rejects a pin with only one coordinate', async () => {
    const res = await api
      .post('/api/issues')
      .field({ ...validIssue, lat: String(validLocation.lat) })
      .expect(400);
    assert.deepEqual(Object.keys(res.body.details), ['location']);
  });

  it('rejects a pin outside Sarajevo or that is not a number', async () => {
    const outside = { ...validIssue, location: { lat: 44.8125, lng: 20.4612 } }; // Belgrade
    const res = await api.post('/api/issues').send(outside).expect(400);
    assert.ok(res.body.details.location);

    const notNumber = await api
      .post('/api/issues')
      .field({ ...validIssue, lat: 'north', lng: '18.41' })
      .expect(400);
    assert.ok(notNumber.body.details.location);
  });
});

describe('upvotes and comments', () => {
  it('adds one upvote per request', async () => {
    const [first] = (await api.get('/api/issues')).body;
    const res = await api.post(`/api/issues/${first.id}/upvote`).expect(200);
    assert.deepEqual(res.body, { upvotes: first.upvotes + 1 });

    await api.post('/api/issues/does-not-exist/upvote').expect(404);
  });

  it('does not lose upvotes sent at the same time', async () => {
    const [first] = (await api.get('/api/issues')).body;
    await Promise.all(Array.from({ length: 10 }, () => api.post(`/api/issues/${first.id}/upvote`)));
    const res = await api.get(`/api/issues/${first.id}`);
    assert.equal(res.body.upvotes, first.upvotes + 10);
  });

  it('adds a comment, defaulting the author to Anonymous', async () => {
    const [first] = (await api.get('/api/issues')).body;
    const res = await api.post(`/api/issues/${first.id}/comments`).send({ text: '  Me too!  ' }).expect(201);
    assert.equal(res.body.text, 'Me too!');
    assert.equal(res.body.author, 'Anonymous');

    const updated = await api.get(`/api/issues/${first.id}`);
    assert.equal(updated.body.comments.at(-1).id, res.body.id);
  });

  it('rejects an empty comment', async () => {
    const [first] = (await api.get('/api/issues')).body;
    const res = await api.post(`/api/issues/${first.id}/comments`).send({ text: '   ' }).expect(400);
    assert.ok(res.body.details.text);
  });

  it('returns 404 when commenting on an unknown issue', async () => {
    await api.post('/api/issues/does-not-exist/comments').send({ text: 'Hello' }).expect(404);
  });
});
