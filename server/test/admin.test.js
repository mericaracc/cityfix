import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { after, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { ADMIN_TOKEN, setupTestServer, validIssue } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

beforeEach(() => server.resetDatabase());
after(() => server.cleanup());

async function firstOpenIssue() {
  const res = await api.get('/api/issues?status=open');
  return res.body[0];
}

describe('PATCH /api/issues/:id/status', () => {
  it('returns 401 without a valid admin token', async () => {
    const issue = await firstOpenIssue();
    await api.patch(`/api/issues/${issue.id}/status`).send({ status: 'resolved' }).expect(401);
    await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('x-admin-token', 'wrong')
      .send({ status: 'resolved' })
      .expect(401);
  });

  it('returns 400 for an unknown status', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('x-admin-token', ADMIN_TOKEN)
      .send({ status: 'done' })
      .expect(400);
    assert.ok(res.body.details.status);
  });

  it('changes the status and appends a history entry', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('x-admin-token', ADMIN_TOKEN)
      .send({ status: 'in_progress', note: 'Crew sent' })
      .expect(200);

    assert.equal(res.body.status, 'in_progress');
    assert.equal(res.body.history.length, issue.history.length + 1);
    assert.equal(res.body.history.at(-1).status, 'in_progress');
    assert.equal(res.body.history.at(-1).note, 'Crew sent');
  });

  it('returns 400 for a note longer than 200 characters', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('x-admin-token', ADMIN_TOKEN)
      .send({ status: 'resolved', note: 'x'.repeat(201) })
      .expect(400);
    assert.ok(res.body.details.note);
  });

  it('returns 404 for an unknown issue', async () => {
    await api
      .patch('/api/issues/does-not-exist/status')
      .set('x-admin-token', ADMIN_TOKEN)
      .send({ status: 'resolved' })
      .expect(404);
  });
});

describe('DELETE /api/issues/:id', () => {
  it('returns 401 without a token', async () => {
    const issue = await firstOpenIssue();
    await api.delete(`/api/issues/${issue.id}`).expect(401);
  });

  it('deletes the issue and its photo', async () => {
    const created = await api
      .post('/api/issues')
      .field(validIssue)
      .attach('photo', Buffer.from('fake image bytes'), { filename: 'bench.jpg', contentType: 'image/jpeg' });
    const photoFile = path.join(server.uploadsDir, path.basename(created.body.photoUrl));
    assert.ok(existsSync(photoFile));

    await api.delete(`/api/issues/${created.body.id}`).set('x-admin-token', ADMIN_TOKEN).expect(204);

    await api.get(`/api/issues/${created.body.id}`).expect(404);
    assert.equal(existsSync(photoFile), false);
  });

  it('returns 404 for an unknown issue', async () => {
    await api.delete('/api/issues/does-not-exist').set('x-admin-token', ADMIN_TOKEN).expect(404);
  });
});
