import request from 'supertest';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { db } from '../src/database/database.ts';
import { notifyPhotoRemoval, publicNotification } from '../src/notifications/notifications.ts';
import type { Notification, Report } from '../src/types.ts';
import {
  admin, app, cookie, resetDatabase, snapshot, englishHistory, get, login, markRead, otherResident, patchReport, postAuth,
  registration, resident, seeded, stillBroken, supportReport,
} from './helpers.ts';

test('Amra owns three seeded reports, one fixed, with two unread history updates', () => {
  const mine = seeded.reports.filter(report => report.authorId === resident.id);
  assert.equal(mine.length, 3);
  assert.equal(mine.filter(report => report.status === 'fixed').length, 1);
  assert.equal(seeded.notifications.length, 2);
  assert.equal(new Set(seeded.notifications.map(item => item.code)).size, 2);
  for (const item of seeded.notifications) {
    const report = mine.find(report => report.code === item.code)!;
    const entry = report.history.at(-1)!;
    assert.deepEqual(item, {
      id: item.id, userId: resident.id, code: report.code, title: report.title,
      status: entry.status, at: entry.at, note: entry.note, read: false,
      translations: { bs: { title: report.translations!.bs.title, note: entry.translations!.bs.note } },
    });
  }
});

test('Bosnian notifications translate seed updates and keep new admin notes as written', async () => {
  const staff = cookie(await login(admin));
  const author = cookie(await login(resident));
  const sample = seeded.reports.find(report => report.code === 'CF-9BG4XT')!;
  const note = 'Bins emptied at noon';
  await patchReport(staff, sample.code, { status: 'fixed', note }).expect(200);
  const { body } = await get('/notifications', author).set('Accept-Language', 'bs').expect(200);
  const [update, original] = body.notifications;
  assert.equal(update.title, sample.translations!.bs.title);
  assert.equal(update.note, note);
  assert.equal(original.title, sample.translations!.bs.title);
  assert.equal(original.note, sample.history.at(-1)!.translations!.bs.note);
});

test('photo removal copies only the translated seed title', async () => {
  const sample = db.prepare('SELECT * FROM reports WHERE authorId = ?').get(resident.id) as Report;
  notifyPhotoRemoval(sample);
  const notice = db.prepare('SELECT * FROM notifications ORDER BY at DESC').get() as Notification;
  assert.ok(sample.titleBs);
  assert.equal(notice.titleBs, sample.titleBs);
  assert.equal(notice.noteBs, null);
  assert.equal(publicNotification(notice, 'bs').title, sample.titleBs);
});

test('both notification endpoints require sign-in', async () => {
  await get('/notifications').expect(401);
  await markRead().expect(401);
});

test('an admin update notifies only the author and real supporters, once each', async () => {
  const staff = cookie(await login(admin));
  const author = cookie(await login(resident));
  const supporter = cookie(await login(otherResident));
  const original = seeded.reports.find(report => report.authorId === resident.id && report.status === 'open')!;
  const { code, title } = original;
  // Even if the acting admin once supported this report, skip their own update.
  const reportWithStaff = { ...original, supporterIds: [...original.supporterIds, admin.id] };
  await resetDatabase({ ...seeded, reports: [reportWithStaff] });
  await supportReport(supporter, code).expect(200);
  const change = { status: 'in_progress', note: '  Crew assigned  ' };
  const { body: { report } } = await patchReport(staff, code, change).expect(200);
  await patchReport(staff, code, change).expect(400);

  const { notifications } = snapshot();
  const added = notifications.filter(item => item.code === code);
  assert.deepEqual(added.map(item => item.userId).sort(), [resident.id, otherResident.id].sort());
  assert.notEqual(added[0].id, added[1].id);
  await get('/notifications', staff).expect(200, { notifications: [], unread: 0 });
  const inbox = await get('/notifications', supporter).expect(200);
  const update = inbox.body.notifications[0];
  assert.ok(update.id);
  // Residents are told what changed, not which staff member changed it.
  const { by, ...entry } = report.history.at(-1)!;
  assert.equal(by.name, admin.name);
  assert.deepEqual(inbox.body, {
    notifications: [{ id: update.id, code, title, ...entry, read: false }], unread: 1,
  });
  const own = await get('/notifications', author).expect(200);
  assert.equal(own.body.unread, 3);
  assert.equal(own.body.notifications[0].code, code);
  await markRead(author).expect(200, { unread: 0 });
  await get('/notifications', supporter).expect(200, inbox.body);
});

test('each inbox keeps 50, shows all 50 and counts and marks all unread', async () => {
  const staff = cookie(await login(admin));
  const session = cookie(await login(resident));
  const notifications = Array.from({ length: 50 }, (_, i) => ({
    ...seeded.notifications[0], id: 'old-' + i, at: new Date(i * 1000).toISOString(),
  }));
  const other = { ...seeded.notifications[1], userId: otherResident.id };
  await resetDatabase({ ...seeded, notifications: [...notifications, other] });
  const { code } = notifications[0];
  await patchReport(staff, code, { status: 'fixed', note: 'Repaired' }).expect(200);
  const data = snapshot();
  assert.equal(data.notifications.length, 51);
  assert.ok(!data.notifications.some(item => item.id === 'old-0'));
  await resetDatabase({ ...data, notifications: data.notifications.toReversed() });
  const { body } = await get('/notifications', session).expect(200);
  assert.equal(body.unread, 50);
  assert.equal(body.notifications.length, 50);
  assert.equal(body.notifications[0].note, 'Repaired');
  assert.deepEqual(body.notifications.slice(1).map((item: { id: string }) => item.id),
    notifications.slice(-49).toReversed().map(item => item.id));
  await markRead(session).expect(200, { unread: 0 });
  const read = await get('/notifications', session).expect(200);
  assert.equal(read.body.unread, 0);
  assert.ok(read.body.notifications.every((item: { read: boolean }) => item.read));
  assert.deepEqual(snapshot().notifications.filter(item => !item.read), [other]);
});

test('only residents can mark a known, fixed report as still broken', async () => {
  const staff = cookie(await login(admin));
  const session = cookie(await login(resident));
  const { code } = seeded.reports.find(report => report.status === 'fixed')!;
  await stillBroken(null, code).expect(401, { error: 'Please sign in' });
  await stillBroken(staff, code).expect(403, { error: 'Staff accounts cannot report or support' });
  await stillBroken(session, 'CF-000000').expect(404, { error: 'No report with this tracking code' });
  for (const status of ['open', 'in_progress']) {
    const report = seeded.reports.find(item => item.status === status)!;
    await stillBroken(session, report.code).expect(400, {
      error: 'Only fixed reports can be marked as still broken',
    });
  }
  assert.deepEqual(snapshot(), seeded);
});

test('the author reopens immediately and only supporters and admins are notified', async () => {
  const secondAdmin = { ...seeded.users.find(user => user.role === 'admin')!, id: 'staff2', email: 'staff2@example.com' };
  await resetDatabase({ ...seeded, users: [...seeded.users, secondAdmin] });
  const author = cookie(await login(resident));
  const supporter = cookie(await login(otherResident));
  const staff = cookie(await login(admin));
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id)!;
  const { code, title } = fixed;
  await supportReport(supporter, code).expect(200);
  const { body: { report } } = await stillBroken(author, code.toLowerCase()).expect(200);
  assert.equal(report.status, 'open');
  assert.equal(report.stillBroken, 0);
  assert.equal(report.stillBrokenByMe, false);
  const entry = report.history.at(-1)!;
  assert.ok(Number.isFinite(Date.parse(entry.at)));
  assert.deepEqual(report.history, [...englishHistory(fixed), {
    status: 'open', at: entry.at, note: 'Reopened — residents say it is still broken',
  }]);
  const data = snapshot();
  const stored = data.reports.find(item => item.code === code)!;
  assert.equal('fixedAt' in stored, false);
  assert.deepEqual(stored.stillBrokenIds, []);
  assert.deepEqual(stored.history, [...fixed.history, { ...entry, by: { id: resident.id, name: resident.name, role: 'resident' } }]);
  assert.deepEqual(data.notifications.filter(item => item.userId === resident.id), seeded.notifications);
  const recipients = data.notifications.filter(item => item.status === 'open').map(item => item.userId);
  assert.deepEqual(recipients.sort(), [admin.id, secondAdmin.id, otherResident.id].sort());
  for (const session of [staff, supporter]) {
    const { body } = await get('/notifications', session).expect(200);
    assert.deepEqual(body, {
      notifications: [{ id: body.notifications[0].id, code, title, ...entry, read: false }], unread: 1,
    });
  }
  await markRead(staff).expect(200, { unread: 0 });
});

test('two distinct non-authors reopen a report, even with simultaneous repeat votes', async () => {
  const first = cookie(await login(otherResident));
  const second = cookie(await postAuth('register', registration).expect(201));
  settleNewAccounts();
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id)!;
  const { code } = fixed;
  await supportReport(second, code).expect(200);
  const votes = await Promise.all([stillBroken(first, code).expect(200), stillBroken(first, code).expect(200)]);
  for (const { body: { report } } of votes) {
    assert.equal(report.stillBroken, 1);
    assert.equal(report.stillBrokenByMe, true);
    assert.equal(report.status, 'fixed');
    assert.deepEqual(report.history, englishHistory(fixed));
  }
  assert.deepEqual(snapshot().notifications, seeded.notifications);
  const tracking = await get('/reports/' + code).expect(200);
  assert.equal(tracking.body.report.stillBroken, 1);
  assert.equal('stillBrokenByMe' in tracking.body.report, false);
  const other = await get('/reports/' + code, second).expect(200);
  assert.equal(other.body.report.stillBrokenByMe, false);
  const { body: { report } } = await stillBroken(second, code).expect(200);
  assert.equal(report.status, 'open');
  assert.equal(report.history.length, fixed.history.length + 1);
  assert.equal(report.stillBroken, 0);
  const { notifications, reports } = snapshot();
  const reopened = reports.find(item => item.code === code)!;
  assert.deepEqual(reopened.stillBrokenIds, []);
  assert.equal('fixedAt' in reopened, false);
  const added = notifications.filter(item => item.status === 'open');
  assert.deepEqual(added.map(item => item.userId).sort(), [admin.id, resident.id].sort());
  await get('/notifications', second).expect(200, { notifications: [], unread: 0 });
});

test('older databases start empty and an admin status change clears pending votes', async () => {
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id)!;
  const old = { ...fixed };
  delete old.stillBrokenIds;
  await resetDatabase({ users: seeded.users, reports: [old], notifications: [] });
  const session = cookie(await login(otherResident));
  const staff = cookie(await login(admin));
  await get('/notifications', session).expect(200, { notifications: [], unread: 0 });
  await markRead(session).expect(200, { unread: 0 });
  const tracking = await get('/reports/' + old.code, session).expect(200);
  assert.equal(tracking.body.report.stillBroken, 0);
  assert.equal(tracking.body.report.stillBrokenByMe, false);
  await stillBroken(session, old.code).expect(200);
  assert.deepEqual(snapshot().reports[0].stillBrokenIds, [otherResident.id]);
  const change = { status: 'in_progress', note: 'Crew assigned' };
  const updated = await patchReport(staff, old.code, change).expect(200);
  assert.equal(updated.body.report.stillBroken, 0);
  const data = snapshot();
  assert.deepEqual(data.reports[0].stillBrokenIds, []);
  assert.deepEqual(data.notifications.map(item => item.userId), [resident.id]);
});

// Makes every account older than one day, as if the new resident signed up yesterday.
function settleNewAccounts() {
  db.prepare('UPDATE users SET createdAt = ?').run(new Date(Date.now() - 2 * 86400000).toISOString());
}

test('accounts younger than a day cannot add support or reopen other residents\' reports', async () => {
  const fresh = cookie(await postAuth('register', registration).expect(201));
  const fixed = seeded.reports.find(report => report.status === 'fixed' && report.authorId === resident.id)!;
  const open = seeded.reports.find(report => report.status === 'open' && report.authorId === resident.id)!;
  const tooNew = { error: 'New accounts can do this 24 hours after signing up' };
  await supportReport(fresh, open.code).expect(403, tooNew);
  await stillBroken(fresh, fixed.code).expect(403, tooNew);
  assert.deepEqual(snapshot().reports, seeded.reports);
  settleNewAccounts();
  await supportReport(fresh, open.code).expect(200);
  await stillBroken(fresh, fixed.code).expect(200);
});

test('only staff can send a short Alert to every real inbox, read independently', async () => {
  const staff = cookie(await login(admin));
  const first = cookie(await login(resident));
  const second = cookie(await login(otherResident));
  const send = (session: string, message: string) =>
    request(app).post('/api/admin/alert').set('Cookie', session).send({ message });
  await request(app).post('/api/admin/alert').send({ message: 'Hello' }).expect(401);
  await send(first, 'Hello').expect(403);
  await send(staff, '   ').expect(400);
  await send(staff, 'x'.repeat(301)).expect(400);
  await get('/notifications/public').expect(200, { alerts: [] });
  await send(staff, '  Tram update  ').expect(200, { sent: 3 });
  const { alerts } = (await get('/notifications/public').expect(200)).body;
  assert.equal(alerts.length, 1);
  assert.deepEqual(Object.keys(alerts[0]).sort(), ['at', 'id', 'note']);
  assert.equal(alerts[0].note, 'Tram update');
  await get('/notifications').expect(401);
  for (const session of [first, second, staff]) {
    const items = (await get('/notifications', session)).body.notifications
      .filter((item: { status: string }) => item.status === 'alert');
    assert.equal(items.length, 1);
    assert.equal(items[0].title, 'Alert');
    assert.equal(items[0].note, 'Tram update');
    assert.equal(items[0].read, false);
  }
  await markRead(first).expect(200);
  assert.equal((await get('/notifications', second)).body.unread, 1);
});
