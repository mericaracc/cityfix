import type Database from 'better-sqlite3';

// Dates are stored as ISO text, for example "2026-12-17T09:30:00.000Z".
// Foreign keys tie each row to the user or report it belongs to. Deleting a report
// also deletes its history, votes, rating and impact rows (ON DELETE CASCADE).
// UNIQUE lets the database itself refuse a second account with the same email,
// a repeated tracking code and a second vote from the same person.
const coreTables: [string, string][] = [
  ['users', `
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    passwordHash TEXT NOT NULL,
    salt TEXT NOT NULL,
    createdAt TEXT NOT NULL`],
  ['reports', `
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
    authorId TEXT REFERENCES users(id)`],
  ['statusChanges', `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    at TEXT NOT NULL,
    note TEXT NOT NULL,
    noteBs TEXT,
    byId TEXT REFERENCES users(id),
    byName TEXT,
    byRole TEXT`],
  ['supports', `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT NOT NULL REFERENCES users(id),
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    UNIQUE (userId, reportId)`],
  ['stillBrokenVotes', `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId TEXT NOT NULL REFERENCES users(id),
    reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    UNIQUE (userId, reportId)`],
  ['follows', `
    userId TEXT NOT NULL REFERENCES users(id),
    neighborhood TEXT NOT NULL,
    PRIMARY KEY (userId, neighborhood)`],
  ['ratings', `
    reportId TEXT PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,
    stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment TEXT NOT NULL`],
  // userId can also be "public:alerts" (city-wide alerts), so it has no foreign key.
  ['notifications', `
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    titleBs TEXT,
    status TEXT NOT NULL,
    note TEXT NOT NULL,
    noteBs TEXT,
    at TEXT NOT NULL,
    read INTEGER NOT NULL`],
];

function tableExists(db: Database.Database, name: string) {
  return db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !== undefined;
}

function columnNames(db: Database.Database, table: string) {
  return (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(column => column.name);
}

// SQLite cannot add a foreign key or a UNIQUE constraint to an existing table with
// ALTER TABLE. Databases made before version 2 are rebuilt once: create the new table,
// copy the rows, drop the old table and give the new one its name.
function rebuild(db: Database.Database, name: string, columns: string) {
  db.exec(`CREATE TABLE ${name}_new (${columns})`);
  const shared = columnNames(db, name).filter(column => columnNames(db, name + '_new').includes(column)).join(', ');
  db.exec(`INSERT INTO ${name}_new (${shared}) SELECT ${shared} FROM ${name}`);
  db.exec(`DROP TABLE ${name}`);
  db.exec(`ALTER TABLE ${name}_new RENAME TO ${name}`);
}

const schemaVersion = 2;
function applySchema(db: Database.Database) {
  const version = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
  if (version > schemaVersion) throw new Error('This database needs a newer version of CityFix');
  for (const [name, columns] of coreTables) {
    if (!tableExists(db, name)) db.exec(`CREATE TABLE ${name} (${columns})`);
    else if (version < schemaVersion) rebuild(db, name, columns);
  }

  db.exec(`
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
  `);

  // One row per report for the severity, plus one row per chosen group and per
  // chosen effect (first normal form: no comma-separated lists inside a column).
  const impactTables: [string, string][] = [
    ['reportImpact', `
      reportId TEXT PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,
      severity TEXT NOT NULL`],
    ['reportAffectedGroups', `
      reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      groupName TEXT NOT NULL,
      PRIMARY KEY (reportId, groupName)`],
    ['reportAccessEffects', `
      reportId TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
      effect TEXT NOT NULL,
      PRIMARY KEY (reportId, effect)`],
  ];
  for (const [name, columns] of impactTables) {
    if (!tableExists(db, name)) db.exec(`CREATE TABLE ${name} (${columns})`);
  }
  // Version 1 kept the choices as text such as "disabled,older" in reportImpact.
  if (columnNames(db, 'reportImpact').includes('affectedGroups')) {
    const rows = db.prepare('SELECT reportId, affectedGroups, accessEffects FROM reportImpact').all() as
      { reportId: string; affectedGroups: string; accessEffects: string }[];
    for (const row of rows) {
      for (const group of row.affectedGroups.split(',').filter(Boolean)) {
        db.prepare('INSERT OR IGNORE INTO reportAffectedGroups (reportId, groupName) VALUES (?, ?)').run(row.reportId, group);
      }
      for (const effect of row.accessEffects.split(',').filter(Boolean)) {
        db.prepare('INSERT OR IGNORE INTO reportAccessEffects (reportId, effect) VALUES (?, ?)').run(row.reportId, effect);
      }
    }
    rebuild(db, 'reportImpact', impactTables[0][1]);
  }

  // Indexes for the columns the queries filter on most: a report's history and votes,
  // a resident's reports and a user's inbox.
  db.exec(`
    CREATE INDEX IF NOT EXISTS statusChangesReport ON statusChanges (reportId);
    CREATE INDEX IF NOT EXISTS supportsReport ON supports (reportId);
    CREATE INDEX IF NOT EXISTS stillBrokenVotesReport ON stillBrokenVotes (reportId);
    CREATE INDEX IF NOT EXISTS reportsAuthor ON reports (authorId);
    CREATE INDEX IF NOT EXISTS reportsStatus ON reports (status);
    CREATE INDEX IF NOT EXISTS notificationsUser ON notifications (userId);
  `);
  db.exec(`PRAGMA user_version = ${schemaVersion}`);
  if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Database has broken references');
}

export function migrate(db: Database.Database) {
  // SQLite only allows changing foreign_keys outside a transaction.
  db.pragma('foreign_keys = OFF');
  try {
    db.transaction(applySchema)(db);
  } finally {
    db.pragma('foreign_keys = ON');
  }
}
