import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { admin, app, cookie, createReport, get, login, otherResident, patchReport, resident } from './helpers.ts';

function post(path: string, session: string, fields: object) {
  return request(app).post('/api/community/' + path).set('Cookie', session).send(fields);
}

test('neighborhood follows are private, idempotent and deliver new reports and updates', async () => {
  const follower = cookie(await login(otherResident));
  const author = cookie(await login(resident));
  const staff = cookie(await login(admin));
  await get('/community/follows').expect(401);
  await post('follows', staff, { name: 'Centar', follow: true }).expect(403);
  await post('follows', follower, { name: 'Unknown', follow: true }).expect(400);
  const name = 'Grbavica';
  for (let i = 0; i < 2; i++) {
    await post('follows', follower, { name, follow: true }).expect(200, { names: [name] });
  }
  await get('/community/follows', author).expect(200, { names: [] });
  const { code } = (await createReport(author, { lat: 43.8496, lng: 18.389 })).body.report;
  await patchReport(staff, code, { status: 'in_progress', note: 'Crew assigned' }).expect(200);
  const count = async () => (await get('/notifications', follower)).body.notifications
    .filter((item: { code: string }) => item.code === code).length;
  assert.equal(await count(), 2);
  await post('follows', follower, { name, follow: false }).expect(200, { names: [] });
  await patchReport(staff, code, { status: 'fixed', note: 'Done' }).expect(200);
  assert.equal(await count(), 2);
});

test('only the author can rate a completed repair and reopening clears its score', async () => {
  const author = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const other = cookie(await login(otherResident));
  const { code } = (await createReport(author)).body.report;
  const path = 'ratings/' + code;
  await post(path, author, { stars: 3 }).expect(409);
  await patchReport(staff, code, { status: 'fixed', note: 'Done' }).expect(200);
  await post(path, other, { stars: 5 }).expect(403);
  await post(path, author, { stars: 6 }).expect(400);
  await post(path, author, { stars: 4, comment: 'What a fuckup' }).expect(400);
  await post(path, author, { stars: 4, comment: 'Bu onarım bok gibi' }).expect(400);
  await post(path, author, { stars: 4, comment: 'Good' }).expect(200);
  await post(path, author, { stars: 5 }).expect(200);
  await get('/community/' + path, author).expect(200, { rating: { stars: 5, comment: '' } });
  await get('/community/ratings', other).expect(403);
  await get('/community/ratings', staff).expect(200, { ratings: [{ code, stars: 5, comment: '' }] });
  await patchReport(staff, code, { status: 'open', note: 'Needs more work' }).expect(200);
  await get('/community/ratings', staff).expect(200, { ratings: [] });
});
