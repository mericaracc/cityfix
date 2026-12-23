import assert from 'node:assert/strict';
import { test } from 'node:test';
import { db } from '../src/database/database.ts';
import { admin, cookie, createReport, login, removeReport, resident, seeded } from './helpers.ts';

function count(sql: string, ...params: unknown[]) {
  return (db.prepare(sql).get(...params) as { count: number }).count;
}

test('the database itself rejects a second account with the same email', () => {
  const user = seeded.users[0];
  assert.throws(() => db.prepare(`INSERT INTO users (id, name, email, role, passwordHash, salt, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run('copy', user.name, user.email, user.role, user.passwordHash, user.salt,
    user.createdAt), /UNIQUE constraint failed: users.email/);
});

test('the database rejects a repeated support and a vote for a report that does not exist', () => {
  const [row] = db.prepare('SELECT userId, reportId FROM supports LIMIT 1').all() as
    { userId: string; reportId: string }[];
  assert.throws(() => db.prepare('INSERT INTO supports (userId, reportId) VALUES (?, ?)').run(row.userId, row.reportId),
    /UNIQUE constraint failed/);
  assert.throws(() => db.prepare('INSERT INTO stillBrokenVotes (userId, reportId) VALUES (?, ?)')
    .run(row.userId, 'missing-report'), /FOREIGN KEY constraint failed/);
});

test('impact choices are stored one per row and deleting a report cascades to every child table', async () => {
  const user = cookie(await login(resident));
  const staff = cookie(await login(admin));
  const fields = { affectedGroups: 'disabled,older', accessEffects: 'blocked', severity: 'high' };
  const { report } = (await createReport(user, fields).expect(201)).body;
  const { id } = db.prepare('SELECT id FROM reports WHERE code = ?').get(report.code) as { id: string };
  assert.deepEqual(db.prepare('SELECT groupName FROM reportAffectedGroups WHERE reportId = ? ORDER BY rowid')
    .all(id), [{ groupName: 'disabled' }, { groupName: 'older' }]);
  db.prepare('INSERT INTO supports (userId, reportId) VALUES (?, ?)').run(seeded.users[1].id, id);
  await removeReport(staff, report.code).expect(204);
  for (const table of ['statusChanges', 'supports', 'reportImpact', 'reportAffectedGroups', 'reportAccessEffects']) {
    assert.equal(count(`SELECT COUNT(*) AS count FROM ${table} WHERE reportId = ?`, id), 0, table);
  }
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
});
