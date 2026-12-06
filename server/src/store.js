import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DB_FILE, SEED_FILE, USERS_FILE, USERS_SEED_FILE } from './config.js';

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

/** Overwrites the issues with the demo data from seed.json, dated relative to today. */
async function resetIssues() {
  const seed = JSON.parse(await readFile(SEED_FILE, 'utf8'));
  await saveJson(DB_FILE, shiftSeedDates(seed));
}

/** Overwrites the users with the demo accounts from users.seed.json (dates are not shifted). */
async function resetUsers() {
  await saveJson(USERS_FILE, JSON.parse(await readFile(USERS_SEED_FILE, 'utf8')));
}

/** Resets issues and users to the demo data (`npm run seed`, and before each test). */
export async function resetToSeed() {
  await resetIssues();
  await resetUsers();
}

/** Issues saved before v3 have no afterPhotoUrl; give them null so every issue has the same shape. */
function withDefaults(issue) {
  return { ...issue, afterPhotoUrl: issue.afterPhotoUrl ?? null };
}

/** Returns all issues. On the very first run the issues file is created from the seed data. */
export async function readIssues() {
  try {
    return JSON.parse(await readFile(DB_FILE, 'utf8')).map(withDefaults);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await resetIssues();
    return readIssues();
  }
}

/** Returns all users (with password hashes). On the very first run users.json is created from the seed. */
export async function readUsers() {
  try {
    return JSON.parse(await readFile(USERS_FILE, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await resetUsers();
    return readUsers();
  }
}

/** Writes to a temporary file first, then renames it: a rename is atomic,
 *  so a reader never sees a half-written file. */
async function saveJson(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  const tempFile = `${file}.tmp`;
  await writeFile(tempFile, JSON.stringify(data, null, 2));
  await rename(tempFile, file);
}

let queue = Promise.resolve();

/**
 * Runs `task` after every earlier write has finished (a promise queue), so two
 * requests can never read the same old data and overwrite each other's changes.
 * One queue serves both files, which keeps the rule simple: one write at a time.
 */
function enqueue(task) {
  const result = queue.then(task);
  // A failed update must not block every later one; the caller still sees the error via `result`.
  queue = result.catch(() => {});
  return result;
}

/**
 * Reads the issues, lets `change` modify the array in place, then saves it.
 * Resolves with whatever `change` returns.
 */
export function updateIssues(change) {
  return enqueue(async () => {
    const issues = await readIssues();
    const value = change(issues);
    await saveJson(DB_FILE, issues);
    return value;
  });
}

/** Same as updateIssues, for the users file. */
export function updateUsers(change) {
  return enqueue(async () => {
    const users = await readUsers();
    const value = change(users);
    await saveJson(USERS_FILE, users);
    return value;
  });
}
