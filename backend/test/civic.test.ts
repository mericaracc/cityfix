import { db } from '../src/database/connection.ts';
import { addDemoEvents } from '../scripts/demoEvents.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { admin, app, cookie, get, login, otherResident, resident } from './helpers.ts';

function post(path: string, session: string, fields: object) {
  return request(app).post('/api/civic/' + path).set('Cookie', session).send(fields);
}

test('staff publish and complete once, residents join once or leave, guests see totals only', async () => {
  const staff = cookie(await login(admin));
  const user = cookie(await login(resident));
  const day = (await get('/civic')).body.today;
  const event = { title: 'Park cleanup', meeting: 'West entrance', lat: 43.85, lng: 18.4, day };
  await request(app).post('/api/civic/events').send(event).expect(401);
  await post('events', user, event).expect(403);
  await post('events', staff, { ...event, day: '2099-02-30' }).expect(400);
  const { id } = (await post('events', staff, event).expect(201)).body;
  const path = 'events/' + id;
  await post(path + '/join', staff, { join: true }).expect(403);
  for (const join of [true, false, true, true]) {
    await post(path + '/join', user, { join }).expect(204);
    assert.equal((await get('/civic', user)).body.events[0].joined, Number(join));
  }
  const guest = (await get('/civic')).body;
  assert.equal(guest.events[0].participants, 1);
  assert.equal(guest.events[0].joined, 0);
  assert.equal(guest.impact.completed, 0);
  const totals = { kg: 50, parks: 1, trees: 3, sites: 2, hours: 10 };
  await post(path + '/finish', user, totals).expect(403);
  await post(path + '/finish', staff, { ...totals, kg: -1 }).expect(400);
  await post(path + '/finish', staff, totals).expect(204);
  await post(path + '/finish', staff, totals).expect(409);
  await post(path + '/join', user, { join: false }).expect(409);
  assert.deepEqual((await get('/civic')).body.impact, { ...totals, completed: 1 });
  const future = (await post('events', staff, { ...event, day: '2099-12-01' })).body;
  await post('events/' + future.id + '/finish', staff, totals).expect(409);
});

test('staff add facilities inside Sarajevo and each resident can update one observation', async () => {
  const staff = cookie(await login(admin));
  const user = cookie(await login(resident));
  const other = cookie(await login(otherResident));
  const place = { name: 'West gate', kind: 'Lift', lat: 43.85, lng: 18.4 };
  await post('places', user, place).expect(403);
  await post('places', staff, { ...place, lat: 90 }).expect(400);
  const { id } = (await post('places', staff, place).expect(201)).body;
  await post('places/' + id, staff, { available: true }).expect(403);
  await post('places/' + id, user, { available: 1 }).expect(400);
  for (const available of [true, false]) await post('places/' + id, user, { available }).expect(204);
  await post('places/' + id, other, { available: true }).expect(204);
  const result = (await get('/civic', user)).body.places[0];
  assert.deepEqual([result.working, result.unavailable, result.mine], [1, 1, 0]);
  assert.equal((await get('/civic')).body.places[0].mine, null);
});

test('demo events are repeatable and only completed work contributes to impact', async () => {
  addDemoEvents();
  addDemoEvents();
  const { events, impact, today } = (await get('/civic')).body;
  assert.equal(events.length, 4);
  assert.equal(events.filter((e: {day: string}) => e.day > today).length, 2);
  assert.deepEqual(impact, { completed: 2, kg: 48, parks: 1, sites: 3, trees: 12, hours: 42 });
});

test('a failed meeting point removes the incomplete event', async () => {
  const staff = cookie(await login(admin));
  const { today, events } = (await get('/civic')).body;
  db.exec("CREATE TEMP TRIGGER fail_point BEFORE INSERT ON meetingPoints BEGIN SELECT RAISE(ABORT, 'test meeting point failure'); END");
  try {
    await post('events', staff, { title: 'Park cleanup', meeting: 'West entrance', lat: 43.85, lng: 18.4, day: today }).expect(500);
    assert.deepEqual((await get('/civic')).body.events, events);
  } finally {
    db.exec('DROP TRIGGER fail_point');
  }
});
