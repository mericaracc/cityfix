import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import request from 'supertest';
import { db } from '../src/database/connection.ts';
import { findReport, reportDetails } from '../src/database/store.ts';
import { publicReport } from '../src/reports/publicReport.ts';
import {
  admin, app, cookie, snapshot, get, jpeg, login, otherResident, patchReport, png, problem,
  repairForm, reportForm, stillBroken, resident, seeded, supportReport, uploadsDir, webp,
} from './helpers.ts';

const photoError = { error: 'Photo must be a JPEG, PNG or WebP image up to 3 MB' };
const noPendingPhoto = { error: 'This report has no photo waiting for review' };

function reviewPhoto(session: string | null, code: string, action: unknown) {
  return patchReport(session, code + '/photo', { action });
}

test('older photos without a review status are public', async () => {
  const { id, code } = seeded.reports[0];
  db.prepare('UPDATE reports SET authorId = ?, photo = ? WHERE id = ?').run(resident.id, '/uploads/old.jpg', id);
  const report = reportDetails(findReport(code)!);
  assert.equal(publicReport(report).photo, report.photo);
  assert.equal(publicReport(report, resident).photoStatus, 'approved');
  assert.equal(publicReport(report, admin).photoStatus, 'approved');
  assert.equal('photoStatus' in publicReport(report, otherResident), false);
});

test('only the author and admins see pending photos until approval', async () => {
  const author = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(author, { photoStatus: 'approved' })
    .attach('photo', jpeg, 'road.jpg').expect(201);
  const { code, photo } = report;
  assert.equal(report.photoStatus, 'pending');
  await request(app).get(photo).expect(404);
  await request(app).head(photo).expect(404);
  await request(app).get(photo).set('Cookie', other).expect(404);
  for (const session of [author, staff]) {
    await request(app).get(photo).set('Cookie', session).expect(200).expect('Cache-Control', /no-store/);
  }
  assert.equal((await get('/admin/summary', staff)).body.photosToReview, 1);
  const queue = await get('/admin/reports', staff).expect(200);
  const pending = queue.body.reports.find((item: { code: string }) => item.code === code)!;
  assert.equal(pending.photo, photo);
  assert.equal(pending.photoStatus, 'pending');

  for (const session of [null, other, author, staff]) {
    const canSee = session === author || session === staff;
    for (const path of ['/reports', '/reports/' + code]) {
      const { body } = await get(path, session).expect(200);
      const item = body.report ?? body.reports.find((item: { code: string }) => item.code === code)!;
      assert.equal(item.photo, canSee ? photo : null);
      assert.equal(item.photoStatus, canSee ? 'pending' : undefined);
    }
  }

  const approved = await reviewPhoto(staff, code.toLowerCase(), 'approve').expect(200);
  assert.equal(approved.body.report.photoStatus, 'approved');
  assert.equal((await get('/admin/summary', staff)).body.photosToReview, 0);
  for (const session of [null, other]) {
    const { body } = await get('/reports/' + code, session).expect(200);
    assert.equal(body.report.photo, photo);
    assert.equal('photoStatus' in body.report, false);
  }
  await reviewPhoto(staff, code, 'remove').expect(400, noPendingPhoto);
  await request(app).get(photo).expect(200);
  assert.deepEqual(snapshot().notifications, seeded.notifications);
});

test('removal deletes the file and notifies only the author once', async () => {
  const author = cookie(await login(otherResident));
  const supporter = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(author).attach('photo', jpeg, 'road.jpg').expect(201);
  const { code, title, photo } = report;
  await patchReport(staff, code, { status: 'in_progress', note: 'Work started' }).expect(200);
  await supportReport(supporter, code).expect(200);

  const results = await Promise.all([reviewPhoto(staff, code, 'remove'), reviewPhoto(staff, code, 'remove')]);
  const [removed, repeat] = results.sort((a, b) => a.status - b.status);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.report.photo, null);
  assert.equal(removed.body.report.photoStatus, null);
  assert.equal(repeat.status, 400);
  assert.deepEqual(repeat.body, noPendingPhoto);
  assert.equal((await get('/admin/summary', staff)).body.photosToReview, 0);
  await request(app).get(photo).expect(404);
  assert.deepEqual(await readdir(uploadsDir), []);
  const { reports, notifications } = snapshot();
  assert.equal(reports[0].photo, null);
  assert.equal('photoStatus' in reports[0], false);
  assert.equal(reports[0].history.length, 2);
  assert.equal(notifications.filter(item => item.code === code).length, 2);
  const { body } = await get('/notifications', author).expect(200);
  const [notice] = body.notifications;
  assert.equal(body.unread, 2);
  assert.ok(notice.id && Number.isFinite(Date.parse(notice.at)));
  assert.deepEqual(notice, {
    id: notice.id, code, title, status: 'in_progress', at: notice.at, read: false,
    note: 'Your photo was removed because it did not show the problem.',
  });
});

test('photo review requires an admin, valid action, known code and pending photo', async () => {
  const author = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(author).attach('photo', jpeg, 'road.jpg').expect(201);
  const before = snapshot();
  await reviewPhoto(null, report.code, 'approve').expect(401);
  await reviewPhoto(author, report.code, 'approve').expect(403);
  for (const action of ['reject', undefined, ['remove']]) {
    await reviewPhoto(staff, report.code, action).expect(400, { error: 'Invalid photo action' });
  }
  await reviewPhoto(staff, 'CF-000000', 'approve').expect(404, { error: 'No report with this tracking code' });
  await reviewPhoto(staff, seeded.reports[0].code, 'remove').expect(400, noPendingPhoto);
  assert.deepEqual(snapshot(), before);
});

test('a cleaned JPEG contains no EXIF location or owner from the upload', async () => {
  const session = cookie(await login(resident));
  const app1 = Buffer.from('\xff\xe1\x00\x10Exif\0\0GPS Sara', 'latin1');
  const original = Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
  const { body: { report } } = await reportForm(session).attach('photo', original, 'phone.jpg').expect(201);
  const image = await request(app).get(report.photo).set('Cookie', session).expect(200).expect('Content-Type', 'image/jpeg');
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
  assert.equal(tracking.body.report.photo, null);
  const image = await request(app).get(report.photo).set('Cookie', session).expect(200)
    .expect('Content-Type', 'image/png')
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', /private, no-store/);
  assert.deepEqual(image.body, png);
});

test('a multipart retry discards the new upload and keeps the original photo', async () => {
  const session = cookie(await login(resident));
  const fields = { requestId: 'photo-retry' };
  const { body: { report } } = await reportForm(session, fields).attach('photo', png, 'first.png').expect(201);
  await reportForm(session, fields).attach('photo', jpeg, 'retry.jpg').expect(200, { report, duplicate: true });
  assert.deepEqual(await readdir(uploadsDir), [report.photo.split('/').at(-1)]);
  const image = await request(app).get(report.photo).set('Cookie', session).expect(200);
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
  assert.deepEqual(snapshot().reports, seeded.reports);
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
  const fixed = seeded.reports.find(report => report.status === 'fixed')!;
  await repairForm(session, fixed.code).expect(400, { error: 'Report already has this status' });
  assert.deepEqual(await readdir(uploadsDir), []);
  assert.deepEqual(snapshot().reports, seeded.reports);
});

test('marking fixed saves the after photo and reopening preserves both photos', async () => {
  const session = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { body: { report } } = await reportForm(session).attach('photo', jpeg, 'before.jpg').expect(201);
  const fixed = await repairForm(staff, report.code).expect(200);
  const { afterPhoto } = fixed.body.report;
  assert.match(afterPhoto, /^\/uploads\/[a-f0-9-]{36}\.webp$/);
  assert.equal(fixed.body.report.photo, report.photo);
  assert.equal(snapshot().reports[0].afterPhoto, afterPhoto);
  const image = await request(app).get(afterPhoto).expect(200).expect('Content-Type', 'image/webp');
  assert.deepEqual(image.body, webp);
  await patchReport(staff, report.code, { status: 'open', note: 'Reopened' }).expect(200);
  const tracking = await get('/reports/' + report.code).expect(200);
  assert.equal(tracking.body.report.photo, null);
  assert.equal(tracking.body.report.afterPhoto, afterPhoto);

  // Fixing again with a new after photo deletes the old file instead of leaving it public.
  const refixed = await repairForm(staff, report.code).expect(200);
  assert.notEqual(refixed.body.report.afterPhoto, afterPhoto);
  await request(app).get(afterPhoto).expect(404);
  const files = await readdir(uploadsDir);
  assert.equal(files.includes(afterPhoto.split('/').pop()), false);
  assert.equal(files.length, 2); // the before photo and the new after photo
});

test('a second repair without a photo does not reuse the previous repair image', async () => {
  const owner = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const { code } = (await reportForm(owner).expect(201)).body.report;
  const old = (await repairForm(staff, code).expect(200)).body.report.afterPhoto;
  await stillBroken(owner, code).expect(200);
  await patchReport(staff, code, { status: 'in_progress', note: 'Checking' }).expect(200);
  await patchReport(staff, code, { status: 'fixed', note: 'Second repair' }).expect(200);
  assert.equal((await get('/reports/' + code)).body.report.afterPhoto, null);
  await request(app).get(old).expect(404);
});
