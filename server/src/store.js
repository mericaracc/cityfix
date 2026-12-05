import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DB_FILE, SEED_FILE } from './config.js';

const HOUR = 60 * 60 * 1000;

/** Every date inside one issue: created, updated, each history step and each comment. */
function datesOf(issue) {
  return [issue.createdAt, issue.updatedAt, ...issue.history.map((h) => h.at), ...issue.comments.map((c) => c.at)];
}

/**
 * Moves every date in the seed data forward by the same amount, so the newest
 * event happened two hours ago. The demo then always looks recent
 * ("3 days ago" instead of "5 weeks ago") while the order of events stays the same.
 */
export function shiftSeedDates(issues, now = Date.now()) {
  const newest = Math.max(...issues.flatMap(datesOf).map((date) => Date.parse(date)));
  const offset = now - 2 * HOUR - newest;
  const shift = (date) => new Date(Date.parse(date) + offset).toISOString();

  return issues.map((issue) => ({
    ...issue,
    createdAt: shift(issue.createdAt),
    updatedAt: shift(issue.updatedAt),
    history: issue.history.map((step) => ({ ...step, at: shift(step.at) })),
    comments: issue.comments.map((comment) => ({ ...comment, at: shift(comment.at) })),
  }));
}

/** Overwrites the database with the demo data from seed.json, dated relative to today. */
export async function resetToSeed() {
  const seed = JSON.parse(await readFile(SEED_FILE, 'utf8'));
  await mkdir(path.dirname(DB_FILE), { recursive: true });
  await saveIssues(shiftSeedDates(seed));
}

/** Issues saved before v3 have no afterPhotoUrl; give them null so every issue has the same shape. */
function withDefaults(issue) {
  return { ...issue, afterPhotoUrl: issue.afterPhotoUrl ?? null };
}

/** Returns all issues. On the very first run the database is created from the seed data. */
export async function readIssues() {
  try {
    return JSON.parse(await readFile(DB_FILE, 'utf8')).map(withDefaults);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await resetToSeed();
    return readIssues();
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
