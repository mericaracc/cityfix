import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DB_FILE, SEED_FILE } from './config.js';

/** Overwrites the database with the demo data from seed.json. */
export async function resetToSeed() {
  await mkdir(path.dirname(DB_FILE), { recursive: true });
  await copyFile(SEED_FILE, DB_FILE);
}

/** Returns all issues. On the very first run the database is created from the seed data. */
export async function readIssues() {
  try {
    return JSON.parse(await readFile(DB_FILE, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await resetToSeed();
    return JSON.parse(await readFile(DB_FILE, 'utf8'));
  }
}

/** Writes to a temporary file first, then renames it: a rename is atomic,
 *  so a reader never sees a half-written file. */
async function saveIssues(issues) {
  const tempFile = `${DB_FILE}.tmp`;
  await writeFile(tempFile, JSON.stringify(issues, null, 2));
  await rename(tempFile, DB_FILE);
}

let queue = Promise.resolve();

/**
 * Reads the issues, lets `change` modify the array in place, then saves it.
 * Each call waits for the previous one to finish (a promise queue), so two
 * requests can never read the same old data and overwrite each other's changes.
 * Resolves with whatever `change` returns.
 */
export function updateIssues(change) {
  const result = queue.then(async () => {
    const issues = await readIssues();
    const value = change(issues);
    await saveIssues(issues);
    return value;
  });
  // A failed update must not block every later one; the caller still sees the error via `result`.
  queue = result.catch(() => {});
  return result;
}
