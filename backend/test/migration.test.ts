import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { migrate } from '../src/database/schema.ts';

test('a failed migration restores the original tables, rows, version and foreign keys', () => {
  const db = new Database(':memory:');
  try {
    db.exec(`
      PRAGMA user_version = 1;
      CREATE TABLE users (id TEXT PRIMARY KEY, legacy TEXT);
      CREATE TABLE reports (id TEXT PRIMARY KEY);
      INSERT INTO reports VALUES ('old-report');
    `);
    // The missing code stops the second rebuild after the first table was replaced.
    assert.throws(() => migrate(db), /NOT NULL/);
    assert.ok(db.prepare('SELECT legacy FROM users'));
    assert.deepEqual(db.prepare('SELECT * FROM reports').all(), [{ id: 'old-report' }]);
    assert.equal(db.pragma('user_version', { simple: true }), 1);
    assert.equal(db.pragma('foreign_keys', { simple: true }), 1);
    assert.equal(db.prepare("SELECT 1 FROM sqlite_master WHERE name LIKE '%_new'").get(), undefined);
  } finally {
    db.close();
  }
});
