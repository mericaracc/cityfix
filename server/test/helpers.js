import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * Points the server at a fresh temporary folder, then loads it.
 * The environment must be set before the import, because config.js reads it
 * once when it is first loaded (node --test runs each file in its own process).
 */
export async function setupTestServer() {
  const tempDir = await mkdtemp(path.join(tmpdir(), 'cityfix-test-'));
  process.env.DB_FILE = path.join(tempDir, 'db.json');
  process.env.USERS_FILE = path.join(tempDir, 'users.json');
  process.env.UPLOADS_DIR = path.join(tempDir, 'uploads');

  const { createApp } = await import('../src/app.js');
  const { resetToSeed } = await import('../src/store.js');
  return {
    app: createApp(),
    resetDatabase: resetToSeed,
    uploadsDir: process.env.UPLOADS_DIR,
    cleanup: () => rm(tempDir, { recursive: true, force: true }),
  };
}

/** A valid issue body; tests override single fields to make it invalid. */
export const validIssue = {
  title: 'Broken bench in the park',
  description: 'The wooden bench next to the fountain has a broken seat plank.',
  category: 'other',
  district: 'centar',
  address: 'Veliki park, by the fountain',
};

/** A pin inside Sarajevo (Veliki park), for tests that send a location. */
export const validLocation = { lat: 43.8591, lng: 18.4157 };

/**
 * Demo accounts from data/users.seed.json. The passwords are the demo ones
 * listed in README.md; they exist only in tests and docs, never in the seed file.
 */
export const DEMO_ACCOUNTS = {
  staff: { email: 'amra@cityfix.demo', password: 'amra-demo-2026', name: 'Amra Hodžić' },
  resident: { email: 'emir@cityfix.demo', password: 'emir-demo-2026', name: 'Emir' },
};

/** Signs in as a demo account ('staff' or 'resident') and returns the "Authorization" header value. */
export async function signIn(api, who) {
  const { email, password } = DEMO_ACCOUNTS[who];
  const res = await api.post('/api/auth/login').send({ email, password }).expect(200);
  return `Bearer ${res.body.token}`;
}
