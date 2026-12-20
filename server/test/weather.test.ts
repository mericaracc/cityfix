import assert from 'node:assert/strict';
import { test } from 'node:test';
import { get } from './helpers.ts';

const weatherResponse = {
  current: {
    temperature_2m: -1,
    apparent_temperature: -4,
    relative_humidity_2m: 82,
    precipitation: 0.4,
    snowfall: 0.2,
    weather_code: 71,
    wind_speed_10m: 12,
  },
  hourly: { time: ['2026-12-20T12:00'], temperature_2m: [-1] },
};

test('weather endpoint returns Sarajevo weather and estimates icy-road risk', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(weatherResponse), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  }));

  const { body } = await get('/weather').expect(200);
  assert.equal(body.location, 'Sarajevo');
  assert.equal(body.current.temperature, -1);
  assert.equal(body.icyRisk, true);
  assert.deepEqual(body.hourly, weatherResponse.hourly);
});

test('weather endpoint caches a successful response for ten minutes', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return new Response(JSON.stringify(weatherResponse), { status: 200 });
  });

  await get('/weather').expect(200);
  t.mock.timers.tick(10 * 60 * 1000 - 1);
  await get('/weather').expect(200);
  assert.equal(calls, 1);
  t.mock.timers.tick(1);
  await get('/weather').expect(200);
  assert.equal(calls, 2);
});

test('weather endpoint returns 502 when Open-Meteo responds with an error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const { body } = await get('/weather').expect(502);
  assert.match(body.error, /Weather information/);
});

test('weather endpoint returns 502 on a network failure', async t => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Network failure');
  });
  const { body } = await get('/weather').expect(502);
  assert.match(body.error, /Unable to retrieve/);
});

test('weather endpoint passes an eight-second timeout to fetch and returns 502 on expiry', async t => {
  const signal = AbortSignal.abort(new DOMException('Timed out', 'TimeoutError'));
  const timeout = t.mock.method(AbortSignal, 'timeout', () => signal);
  const request = t.mock.method(globalThis, 'fetch', async (_url: string, options?: RequestInit) => {
    options?.signal?.throwIfAborted();
    return Response.json(weatherResponse);
  });

  await get('/weather').expect(502);
  assert.deepEqual(timeout.mock.calls[0].arguments, [8000]);
  assert.equal(request.mock.calls[0].arguments[1]?.signal, signal);
});
