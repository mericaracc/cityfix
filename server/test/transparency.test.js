import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import request from 'supertest';
import { DISTRICT_IDS } from '../src/constants.js';
import { EXPORT_FIELDS, toCsv, toExportRecord } from '../src/export.js';
import { computeDistrictStatus, computeStats, median, resolvedAt } from '../src/stats.js';
import { setupTestServer } from './helpers.js';

const server = await setupTestServer();
const api = request(server.app);

after(() => server.cleanup());

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2027-01-31T12:00:00.000Z');
const daysAgo = (days) => new Date(NOW - days * DAY).toISOString();

/** A minimal issue for the pure functions; history is built from [status, daysAgo] pairs. */
function makeIssue({ district = 'centar', status = 'open', created = 1, steps = [] }) {
  const history = [{ status: 'open', at: daysAgo(created) }, ...steps.map(([s, d]) => ({ status: s, at: daysAgo(d) }))];
  return { district, status, category: 'road', createdAt: daysAgo(created), history };
}

describe('stats helpers', () => {
  it('median handles odd, even and empty lists', () => {
    assert.equal(median([5, 1, 3]), 3);
    assert.equal(median([4, 1, 3, 2]), 2.5);
    assert.equal(median([]), null);
  });

  it('resolvedAt uses the latest history step that set resolved', () => {
    const issue = makeIssue({ status: 'resolved', created: 20, steps: [['resolved', 15], ['open', 10], ['resolved', 5]] });
    assert.equal(resolvedAt(issue), daysAgo(5));
    assert.equal(resolvedAt(makeIssue({})), null);
  });
});

describe('computeStats transparency fields', () => {
  it('counts new reports per week and how fast resolved ones were fixed', () => {
    const issues = [
      makeIssue({ created: 1 }), // this week
      makeIssue({ created: 6.9 }), // this week
      makeIssue({ created: 7.1 }), // previous week
      makeIssue({ created: 20, status: 'resolved', steps: [['resolved', 18]] }), // fixed in 2 days
      makeIssue({ created: 30, status: 'resolved', steps: [['resolved', 20]] }), // fixed in 10 days
      makeIssue({ created: 40, status: 'resolved', steps: [['resolved', 36]] }), // fixed in 4 days
    ];
    const stats = computeStats(issues, NOW);
    assert.equal(stats.newThisWeek, 2);
    assert.equal(stats.newPreviousWeek, 1);
    assert.equal(stats.resolvedWithin7DaysRate, 2 / 3);
    assert.equal(stats.medianDaysToResolve, 4);
  });

  it('gives 0 and null when nothing is resolved', () => {
    const stats = computeStats([makeIssue({})], NOW);
    assert.equal(stats.resolvedWithin7DaysRate, 0);
    assert.equal(stats.medianDaysToResolve, null);
  });
});

describe('computeDistrictStatus', () => {
  it('returns all six districts in order with the right state', () => {
    const issues = [
      makeIssue({ district: 'stari-grad', created: 14 }), // waited 14 days -> needs attention
      makeIssue({ district: 'stari-grad', status: 'in_progress', created: 2 }),
      makeIssue({ district: 'centar', created: 13 }), // 13 days -> in hand
      makeIssue({ district: 'centar', status: 'resolved', created: 40, steps: [['resolved', 10]] }),
      makeIssue({ district: 'ilidza', status: 'resolved', created: 60, steps: [['resolved', 31]] }), // too long ago
      makeIssue({ district: 'ilidza', status: 'rejected', created: 50 }), // rejected is not unresolved
    ];
    const rows = computeDistrictStatus(issues, NOW);
    assert.deepEqual(
      rows.map((row) => row.district),
      DISTRICT_IDS,
    );
    const byId = Object.fromEntries(rows.map((row) => [row.district, row]));
    assert.deepEqual(byId['stari-grad'], {
      district: 'stari-grad',
      unresolved: 2,
      oldestUnresolvedDays: 14,
      resolvedLast30Days: 0,
      state: 'needs_attention',
    });
    assert.equal(byId.centar.state, 'in_hand');
    assert.equal(byId.centar.resolvedLast30Days, 1);
    assert.deepEqual(byId.ilidza, {
      district: 'ilidza',
      unresolved: 0,
      oldestUnresolvedDays: null,
      resolvedLast30Days: 0,
      state: 'clear',
    });
  });
});

describe('toCsv', () => {
  it('quotes commas, quotes and line breaks, and leaves plain values alone', () => {
    const csv = toCsv(
      [
        { a: 'plain', b: 'one, two' },
        { a: 'say "hi"', b: 'line\nbreak' },
        { a: null, b: 42 },
      ],
      ['a', 'b'],
    );
    assert.equal(csv, 'a,b\r\nplain,"one, two"\r\n"say ""hi""","line\nbreak"\r\n,42\r\n');
  });

  it('stops text cells from running as spreadsheet formulas, but keeps numbers', () => {
    const csv = toCsv(
      [
        { a: '=1+1', b: -5 },
        { a: '@SUM(A1)', b: '+cmd' },
        { a: '-x', b: 'ok' },
      ],
      ['a', 'b'],
    );
    assert.equal(csv, "a,b\r\n'=1+1,-5\r\n'@SUM(A1),'+cmd\r\n'-x,ok\r\n");
  });
});

describe('GET /api/stats/districts', () => {
  it('returns one row per district with a valid state', async () => {
    const res = await api.get('/api/stats/districts').expect(200);
    assert.deepEqual(
      res.body.map((row) => row.district),
      DISTRICT_IDS,
    );
    for (const row of res.body) {
      assert.ok(['clear', 'in_hand', 'needs_attention'].includes(row.state));
      assert.equal(row.state === 'clear', row.unresolved === 0);
      assert.equal(row.oldestUnresolvedDays === null, row.unresolved === 0);
    }
  });
});

describe('GET /api/stats transparency fields', () => {
  it('includes weekly counts, the 7-day rate and the median', async () => {
    const res = await api.get('/api/stats').expect(200);
    const { newThisWeek, newPreviousWeek, resolvedWithin7DaysRate, medianDaysToResolve } = res.body;
    assert.ok(Number.isInteger(newThisWeek) && newThisWeek >= 0);
    assert.ok(Number.isInteger(newPreviousWeek) && newPreviousWeek >= 0);
    assert.ok(resolvedWithin7DaysRate >= 0 && resolvedWithin7DaysRate <= 1);
    assert.equal(typeof medianDaysToResolve, 'number'); // the seed has resolved issues
  });
});

describe('open data export', () => {
  it('GET /api/export.json lists every issue without names or comments', async () => {
    const all = await api.get('/api/issues').expect(200);
    const res = await api.get('/api/export.json').expect(200);
    assert.equal(res.body.length, all.body.length);
    for (const record of res.body) {
      assert.deepEqual(Object.keys(record), EXPORT_FIELDS);
      assert.equal(record.reporterName, undefined);
      assert.equal(record.comments, undefined);
    }
  });

  it('GET /api/export.csv downloads a CSV file with a header row', async () => {
    const res = await api.get('/api/export.csv').expect(200);
    assert.match(res.headers['content-type'], /^text\/csv/);
    assert.equal(res.headers['content-disposition'], 'attachment; filename="cityfix-sarajevo.csv"');
    assert.ok(res.text.startsWith('\uFEFF'), 'starts with a UTF-8 byte order mark for Excel');
    const lines = res.text.slice(1).trimEnd().split('\r\n');
    assert.equal(lines[0], EXPORT_FIELDS.join(','));
    assert.ok(!res.text.includes('reporterName'));
  });

  it('a pin-less issue exports empty lat and lng', () => {
    const record = toExportRecord({ id: 'x', location: null });
    assert.equal(record.lat, null);
    assert.equal(record.lng, null);
  });
});
