import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { after, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { setupTestServer, signIn, validIssue } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

let staffAuth; // "Bearer <token>" of the demo staff account, fresh for each test

beforeEach(async () => {
  await server.resetDatabase();
  staffAuth = await signIn(api, 'staff');
});
after(() => server.cleanup());

async function firstOpenIssue() {
  const res = await api.get('/api/issues?status=open');
  return res.body[0];
}

describe('PATCH /api/issues/:id/status', () => {
  it('returns 401 without a valid sign-in token', async () => {
    const issue = await firstOpenIssue();
    await api.patch(`/api/issues/${issue.id}/status`).send({ status: 'resolved' }).expect(401);
    await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', 'Bearer wrong')
      .send({ status: 'resolved' })
      .expect(401);
  });

  it('returns 400 for an unknown status', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', staffAuth)
      .send({ status: 'done' })
      .expect(400);
    assert.ok(res.body.details.status);
  });

  it('changes the status and appends a history entry', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', staffAuth)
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
      .set('Authorization', staffAuth)
      .send({ status: 'resolved', note: 'x'.repeat(201) })
      .expect(400);
    assert.ok(res.body.details.note);
  });

  it('returns 404 for an unknown issue', async () => {
    await api
      .patch('/api/issues/does-not-exist/status')
      .set('Authorization', staffAuth)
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

    await api.delete(`/api/issues/${created.body.id}`).set('Authorization', staffAuth).expect(204);

    await api.get(`/api/issues/${created.body.id}`).expect(404);
    assert.equal(existsSync(photoFile), false);
  });

  it('returns 404 for an unknown issue', async () => {
    await api.delete('/api/issues/does-not-exist').set('Authorization', staffAuth).expect(404);
  });
});

describe('after photo on PATCH /api/issues/:id/status', () => {
  const image = (name) => [Buffer.from(`fake ${name} bytes`), { filename: `${name}.jpg`, contentType: 'image/jpeg' }];
  const uploadedFile = (url) => path.join(server.uploadsDir, path.basename(url));

  function resolveWithPhoto(id, name, status = 'resolved') {
    return api
      .patch(`/api/issues/${id}/status`)
      .set('Authorization', staffAuth)
      .field({ status, note: 'Fixed' })
      .attach('afterPhoto', ...image(name));
  }

  it('saves the after photo when the issue is resolved', async () => {
    const issue = await firstOpenIssue();
    assert.equal(issue.afterPhotoUrl, null);
    const res = await resolveWithPhoto(issue.id, 'after').expect(200);

    assert.equal(res.body.status, 'resolved');
    assert.equal(res.body.history.at(-1).note, 'Fixed');
    assert.match(res.body.afterPhotoUrl, /^\/uploads\/.+\.jpg$/);
    assert.ok(existsSync(uploadedFile(res.body.afterPhotoUrl)));
  });

  it('returns 400 for an after photo with any other status', async () => {
    const issue = await firstOpenIssue();
    const res = await resolveWithPhoto(issue.id, 'after', 'in_progress').expect(400);
    assert.ok(res.body.details.afterPhoto);
  });

  it('returns 400 with details.afterPhoto for a file that is not an image', async () => {
    const issue = await firstOpenIssue();
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', staffAuth)
      .field({ status: 'resolved' })
      .attach('afterPhoto', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' })
      .expect(400);
    assert.ok(res.body.details.afterPhoto);
  });

  it('replaces an older after photo and deletes its file', async () => {
    const issue = await firstOpenIssue();
    const first = await resolveWithPhoto(issue.id, 'first').expect(200);
    const second = await resolveWithPhoto(issue.id, 'second').expect(200);

    assert.notEqual(second.body.afterPhotoUrl, first.body.afterPhotoUrl);
    assert.equal(existsSync(uploadedFile(first.body.afterPhotoUrl)), false);
    assert.ok(existsSync(uploadedFile(second.body.afterPhotoUrl)));
  });

  it('keeps the after photo when the status later changes by JSON', async () => {
    const issue = await firstOpenIssue();
    const resolved = await resolveWithPhoto(issue.id, 'after').expect(200);
    const res = await api
      .patch(`/api/issues/${issue.id}/status`)
      .set('Authorization', staffAuth)
      .send({ status: 'in_progress', note: 'Reopened' })
      .expect(200);
    assert.equal(res.body.status, 'in_progress');
    assert.equal(res.body.afterPhotoUrl, resolved.body.afterPhotoUrl);
  });

  it('DELETE removes both the report photo and the after photo', async () => {
    const created = await api.post('/api/issues').field(validIssue).attach('photo', ...image('before'));
    const resolved = await resolveWithPhoto(created.body.id, 'after').expect(200);
    const files = [uploadedFile(created.body.photoUrl), uploadedFile(resolved.body.afterPhotoUrl)];
    assert.ok(files.every((file) => existsSync(file)));

    await api.delete(`/api/issues/${created.body.id}`).set('Authorization', staffAuth).expect(204);
    assert.ok(files.every((file) => !existsSync(file)));
  });

  it('treats old records without afterPhotoUrl as null', async () => {
    const issues = JSON.parse(await readFile(process.env.DB_FILE, 'utf8'));
    for (const issue of issues) delete issue.afterPhotoUrl;
    await writeFile(process.env.DB_FILE, JSON.stringify(issues));

    const res = await api.get(`/api/issues/${issues[0].id}`).expect(200);
    assert.equal(res.body.afterPhotoUrl, null);
  });
});
