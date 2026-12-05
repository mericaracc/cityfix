import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const ADMIN_TOKEN = 'test-admin-token';

/**
 * Points the server at a fresh temporary folder, then loads it.
 * The environment must be set before the import, because config.js reads it
 * once when it is first loaded (node --test runs each file in its own process).
 */
export async function setupTestServer() {
  const tempDir = await mkdtemp(path.join(tmpdir(), 'cityfix-test-'));
  process.env.DB_FILE = path.join(tempDir, 'db.json');
  process.env.UPLOADS_DIR = path.join(tempDir, 'uploads');
  process.env.ADMIN_TOKEN = ADMIN_TOKEN;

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
