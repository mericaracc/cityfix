import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { admin, app, cookie, get, login, resident } from './helpers.ts';

const alert = {
  title: 'Tram service', message: 'Service update', level: 'critical',
  neighborhood: 'Centar', starts: '2020-01-01T00:00', ends: '2099-01-01T00:00',
};

function save(token: string, body: object) {
  return request(app).post('/api/alerts').set('Cookie', token).send(body);
}

test('staff manage alerts, residents and guests cannot modify or see future posts', async () => {
  const staff = cookie(await login(admin));
  const user = cookie(await login(resident));
  await request(app).post('/api/alerts').send(alert).expect(401);
  await save(user, alert).expect(403);
  const { id } = (await save(staff, alert).expect(201)).body;
  await save(staff, { ...alert, starts: '2098-01-01T00:00', title: 'Future' }).expect(201);
  const staffView = (await get('/alerts', staff)).body;
  assert.match(staffView.now, /^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
  assert.equal(staffView.alerts.find((a: { title: string }) => a.title === 'Future').state, 'scheduled');
  for (const token of [undefined, user]) {
    assert.deepEqual((await get('/alerts', token)).body.alerts, [{ ...alert, id, state: 'active' }]);
  }
  await save(user, { ...alert, id }).expect(403);
  await save(staff, { ...alert, id, neighborhood: '', ends: staffView.now }).expect(200);
  assert.equal((await get('/alerts')).body.alerts[0].state, 'archive');
  await request(app).delete('/api/alerts/' + id).set('Cookie', user).expect(403);
  await request(app).delete('/api/alerts/' + id).set('Cookie', staff).expect(204);
  assert.deepEqual((await get('/alerts')).body.alerts, []);
});

test('invalid dates, levels, neighborhoods and empty content cannot be published', async () => {
  const staff = cookie(await login(admin));
  for (const change of [{ title: ' ' }, { message: '' }, { starts: alert.ends }, { ends: '2099-02-30T09:00' },
    { level: 'urgent' }, { neighborhood: 'Unknown' }]) {
    await save(staff, { ...alert, ...change }).expect(400);
  }
});
