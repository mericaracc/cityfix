import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { createTables } from '../src/database/schema.ts';

test('a database from before the impact rows were split asks for a fresh seed', () => {
  const db = new Database(':memory:');
  try {
    db.exec('CREATE TABLE reportImpact (reportId TEXT PRIMARY KEY, affectedGroups TEXT, accessEffects TEXT, severity TEXT)');
    assert.throws(() => createTables(db), /npm run seed/);
  } finally {
    db.close();
  }
});

test('a new database gets every table and checks foreign keys', () => {
  const db = new Database(':memory:');
  try {
    createTables(db);
    assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'reportAffectedGroups'").get());
    assert.throws(() => db.prepare("INSERT INTO supports (userId, reportId) VALUES ('nobody', 'nothing')").run(),
      /FOREIGN KEY/);
  } finally {
    db.close();
  }
});
