import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import request from 'supertest';
import { readJson } from '../src/store.js';
import {
  admin, app, cookie, dbFile, get, jpeg, login, patchReport, png, problem,
  repairForm, reportForm, resident, seeded, uploadsDir, webp,
} from './helpers.js';

const photoError = { error: 'Photo must be a JPEG, PNG or WebP image up to 3 MB' };

test('a public JPEG contains no EXIF location or owner from the upload', async () => {
  const session = cookie(await login(resident));
  const app1 = Buffer.from('\xff\xe1\x00\x10Exif\0\0GPS Sara', 'latin1');
  const original = Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
  const { body: { report } } = await reportForm(session).attach('photo', original, 'phone.jpg').expect(201);
  const image = await request(app).get(report.photo).expect(200).expect('Content-Type', 'image/jpeg');
  assert.doesNotMatch(image.body.toString('latin1'), /Exif|GPS|Sara/);
  assert.deepEqual(image.body, jpeg);
});

test('multipart reports use numeric coordinates and serve a UUID photo named by its bytes', async () => {
  const session = cookie(await login(resident));
  // Insert a text chunk with its checksum just before IEND.
  const text = Buffer.from('\0\0\0\x0etEXtOwner\0GPS Sara\x05\xe8\x38\x72', 'latin1');
  const original = Buffer.concat([png.subarray(0, -12), text, png.subarray(-12)]);
  // The browser says JPEG, but the actual bytes are PNG.
  const { body: { report } } = await reportForm(session).attach('photo', original, 'original.jpg').expect(201);
  assert.equal(report.lat, problem.lat);
  assert.equal(report.lng, problem.lng);
  assert.equal(report.afterPhoto, null);
  assert.match(report.photo, /^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.png$/);
  const name = report.photo.split('/').at(-1);
  assert.deepEqual(await readdir(uploadsDir), [name]);
  assert.deepEqual(await readFile(join(uploadsDir, name)), png);
  const tracking = await get('/reports/' + report.code).expect(200);
  assert.equal(tracking.body.report.photo, report.photo);
  const image = await request(app).get(report.photo).expect(200)
    .expect('Content-Type', 'image/png')
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', /max-age=31536000, immutable/);
  assert.deepEqual(image.body, png);
});

test('a multipart retry discards the new upload and keeps the original photo', async () => {
  const session = cookie(await login(resident));
  const fields = { requestId: 'photo-retry' };
  const { body: { report } } = await reportForm(session, fields).attach('photo', png, 'first.png').expect(201);
  await reportForm(session, fields).attach('photo', jpeg, 'retry.jpg').expect(200, { report, duplicate: true });
  assert.deepEqual(await readdir(uploadsDir), [report.photo.split('/').at(-1)]);
  const image = await request(app).get(report.photo).expect(200);
  assert.deepEqual(image.body, png);
});

test('multipart requests can omit both photos', async () => {
  const session = cookie(await login(resident));
  const { body: { report } } = await reportForm(session).expect(201);
  assert.equal(report.photo, null);
  const staff = cookie(await login(admin));
  const fixed = await request(app).patch('/api/admin/reports/' + report.code)
    .set('Cookie', staff).field({ status: 'fixed', note: 'Repaired' }).expect(200);
  assert.equal(fixed.body.report.afterPhoto, null);
  assert.deepEqual(await readdir(uploadsDir), []);
});

test('incorrect signatures and truncated images leave no files or reports', async () => {
  const session = cookie(await login(resident));
  for (const bytes of [Buffer.from('GIF89a'), jpeg.subarray(0, 2), png.subarray(0, 7),
    Buffer.from('RIFF1234WAVE'), Buffer.from('FAKE1234WEBP'),
    jpeg.subarray(0, -2), png.subarray(0, -1), webp.subarray(0, -1)]) {
    await reportForm(session).attach('photo', bytes, 'photo.jpg').expect(400, photoError);
  }
  assert.deepEqual(await readdir(uploadsDir), []);
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('Multer rejects unexpected fields and extra photos without keeping the first file', async () => {
  const session = cookie(await login(resident));
  await reportForm(session).attach('afterPhoto', jpeg, 'test.jpg').expect(400, photoError);
  await reportForm(session).attach('photo', jpeg, 'one.jpg')
    .attach('photo', png, 'two.png').expect(400, photoError);
  assert.deepEqual(await readdir(uploadsDir), []);
});

test('3 MB JPEG is accepted, one byte more is rejected and cleaned up', async () => {
  const session = cookie(await login(resident));
  // JPEG allows extra FF fill bytes before a marker.
  const padding = Buffer.alloc(3 * 1024 * 1024 - jpeg.length, 0xff);
  const limit = Buffer.concat([jpeg.subarray(0, 2), padding, jpeg.subarray(2)]);
  const oversized = Buffer.concat([limit.subarray(0, 2), Buffer.from([0xff]), limit.subarray(2)]);
  await reportForm(session).attach('photo', oversized, 'large.jpg').expect(400, photoError);
  assert.deepEqual(await readdir(uploadsDir), []);
  const res = await reportForm(session).attach('photo', limit, 'limit.jpg').expect(201);
  assert.match(res.body.report.photo, /\.jpg$/);
});

test('invalid report fields and forbidden uploads leave no files', async () => {
  const session = cookie(await login(resident));
  const staff = cookie(await login(admin));
  await reportForm(session, { title: 'Bad' }).attach('photo', jpeg, 'test.jpg')
    .expect(400, { error: 'Title must be between 5 and 80 characters' });
  await reportForm(staff).attach('photo', png, 'test.png').expect(403);
  await repairForm(session, seeded.reports[0].code).expect(403);
  assert.deepEqual(await readdir(uploadsDir), []);
});

test('after photos require a valid change to fixed and are removed on any rejection', async () => {
  const session = cookie(await login(admin));
  const { code } = seeded.reports[0];
  await repairForm(session, code, { status: 'in_progress' }).expect(400, {
    error: 'An after photo can only be added when marking fixed',
  });
  await repairForm(session, code, { note: ' ' }).expect(400);
  await repairForm(session, 'CF-000000').expect(404);
  const fixed = seeded.reports.find(report => report.status === 'fixed');
  await repairForm(session, fixed.code).expect(400, { error: 'Report already has this status' });
  assert.deepEqual(await readdir(uploadsDir), []);
  assert.deepEqual((await readJson(dbFile)).reports, seeded.reports);
});

test('marking fixed saves the after photo and reopening preserves both photos', async () => {
  const session = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(session).attach('photo', jpeg, 'before.jpg').expect(201);
  const fixed = await repairForm(staff, report.code).expect(200);
  const { afterPhoto } = fixed.body.report;
  assert.match(afterPhoto, /^\/uploads\/[a-f0-9-]{36}\.webp$/);
  assert.equal(fixed.body.report.photo, report.photo);
  assert.equal((await readJson(dbFile)).reports[0].afterPhoto, afterPhoto);
  const image = await request(app).get(afterPhoto).expect(200).expect('Content-Type', 'image/webp');
  assert.deepEqual(image.body, webp);
  await patchReport(staff, report.code, { status: 'open', note: 'Reopened' }).expect(200);
  const tracking = await get('/reports/' + report.code).expect(200);
  assert.equal(tracking.body.report.photo, report.photo);
  assert.equal(tracking.body.report.afterPhoto, afterPhoto);

  // Fixing again with a new after photo deletes the old file instead of leaving it public.
  const refixed = await repairForm(staff, report.code).expect(200);
  assert.notEqual(refixed.body.report.afterPhoto, afterPhoto);
  await request(app).get(afterPhoto).expect(404);
  const files = await readdir(uploadsDir);
  assert.equal(files.includes(afterPhoto.split('/').pop()), false);
  assert.equal(files.length, 2); // the before photo and the new after photo
});
