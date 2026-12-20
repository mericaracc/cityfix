import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

// The test runner works on its own file, so tests never touch the demo data.
export const testing = process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
const file = new URL(testing ? '../data/cityfix-test.db' : '../data/cityfix.db', import.meta.url);
export const db = new Database(fileURLToPath(file));

// Dates are stored as ISO text, for example "2026-12-17T09:30:00.000Z".
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    passwordHash TEXT NOT NULL,
    salt TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    titleBs TEXT,
    descriptionBs TEXT,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    neighborhood TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    photo TEXT,
    photoStatus TEXT,
    afterPhoto TEXT,
    createdAt TEXT NOT NULL,
    fixedAt TEXT,
    requestId TEXT,
    authorId TEXT
  );

  CREATE TABLE IF NOT EXISTS statusChanges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reportId TEXT NOT NULL,
    status TEXT NOT NULL,
    at TEXT NOT NULL,
    note TEXT NOT NULL,
    noteBs TEXT,
    byId TEXT,
    byName TEXT,
    byRole TEXT
  );

  CREATE TABLE IF NOT EXISTS supports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT NOT NULL,
    reportId TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS stillBrokenVotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT NOT NULL,
    reportId TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS follows (
    userId TEXT NOT NULL,
    neighborhood TEXT NOT NULL,
    PRIMARY KEY (userId, neighborhood)
  );

  CREATE TABLE IF NOT EXISTS ratings (
    reportId TEXT PRIMARY KEY,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    titleBs TEXT,
    status TEXT NOT NULL,
    note TEXT NOT NULL,
    noteBs TEXT,
    at TEXT NOT NULL,
    read INTEGER NOT NULL
  )
`);
