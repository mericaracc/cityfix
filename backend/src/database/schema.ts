import type Database from 'better-sqlite3';

// Dates are stored as ISO text, for example "2026-12-17T09:30:00.000Z".
// Foreign keys tie each row to the user or report it belongs to. Deleting a report
// also deletes its history, votes, rating and impact rows (ON DELETE CASCADE).
// better-sqlite3 checks foreign keys by default.
// UNIQUE lets the database itself refuse a second account with the same email,
// a repeated tracking code and a second vote from the same person.
const tables = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    passwordHash TEXT NOT NULL,
    salt TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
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
    authorId TEXT REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS statusChanges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    at TEXT NOT NULL,
    note TEXT NOT NULL,
    noteBs TEXT,
    byId TEXT REFERENCES users(id),
    byName TEXT,
    byRole TEXT
  );
  CREATE TABLE IF NOT EXISTS supports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT NOT NULL REFERENCES users(id),
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    UNIQUE (userId, reportId)
  );
  CREATE TABLE IF NOT EXISTS stillBrokenVotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT NOT NULL REFERENCES users(id),
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    UNIQUE (userId, reportId)
  );
  CREATE TABLE IF NOT EXISTS follows (
    userId TEXT NOT NULL REFERENCES users(id),
    neighborhood TEXT NOT NULL,
    PRIMARY KEY (userId, neighborhood)
  );
  CREATE TABLE IF NOT EXISTS ratings (
    reportId TEXT PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment TEXT NOT NULL
  );
  -- userId can also be "public:alerts" (city-wide alerts), so it has no foreign key.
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
  );
  -- One row per report for the severity, plus one row per chosen group and per
  -- chosen effect (first normal form: no comma-separated lists inside a column).
  CREATE TABLE IF NOT EXISTS reportImpact (
    reportId TEXT PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,
    severity TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS reportAffectedGroups (
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    groupName TEXT NOT NULL,
    PRIMARY KEY (reportId, groupName)
  );
  CREATE TABLE IF NOT EXISTS reportAccessEffects (
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    effect TEXT NOT NULL,
    PRIMARY KEY (reportId, effect)
  );
  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, meeting TEXT NOT NULL,
    day TEXT NOT NULL, finished INTEGER NOT NULL DEFAULT 0,
    kg INTEGER DEFAULT 0, trees INTEGER DEFAULT 0, hours INTEGER DEFAULT 0,
    sites INTEGER DEFAULT 0, parks INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS meetingPoints (
    activity INTEGER PRIMARY KEY REFERENCES activities(id),
    lat REAL NOT NULL, lng REAL NOT NULL
  );
  CREATE TABLE IF NOT EXISTS volunteers (
    activity INTEGER NOT NULL REFERENCES activities(id),
    userId TEXT NOT NULL REFERENCES users(id), PRIMARY KEY(activity,userId)
  );
  CREATE TABLE IF NOT EXISTS facilities (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL,
    lat REAL NOT NULL, lng REAL NOT NULL, sample INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS observations (
    facility INTEGER NOT NULL REFERENCES facilities(id),
    userId TEXT NOT NULL REFERENCES users(id), available INTEGER NOT NULL,
    observed TEXT NOT NULL, PRIMARY KEY(facility,userId)
  );
  INSERT OR IGNORE INTO facilities VALUES
    (1,'Centar','Ramp',43.8588,18.4216,1),
    (2,'Marijin Dvor','Lift',43.8561,18.4087,1),
    (3,'Skenderija','Accessible toilet',43.8556,18.4136,1),
    (4,'Baščaršija','Accessible parking',43.8597,18.4312,1);
  -- Indexes for the columns the queries filter on most: a report's history and votes,
  -- a resident's reports and a user's inbox.
  CREATE INDEX IF NOT EXISTS statusChangesReport ON statusChanges (reportId);
  CREATE INDEX IF NOT EXISTS supportsReport ON supports (reportId);
  CREATE INDEX IF NOT EXISTS stillBrokenVotesReport ON stillBrokenVotes (reportId);
  CREATE INDEX IF NOT EXISTS reportsAuthor ON reports (authorId);
  CREATE INDEX IF NOT EXISTS reportsStatus ON reports (status);
  CREATE INDEX IF NOT EXISTS notificationsUser ON notifications (userId);
`;

// Databases made before 23 December 2026 keep the impact choices as text such as
// "disabled,older" in reportImpact. CREATE TABLE IF NOT EXISTS leaves such a table as it is.
function isOldDatabase(db: Database.Database) {
  try {
    db.prepare('SELECT affectedGroups FROM reportImpact').get();
    return true;
  } catch {
    return false;
  }
}

export function createTables(db: Database.Database) {
  db.exec(tables);
  if (isOldDatabase(db)) {
    throw new Error('This database was made by an older CityFix. Delete the .db file in backend/data and run npm run seed.');
  }
}
