import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

/** Absolute path of the /server folder, so paths work no matter where node is started from. */
const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load server/.env into process.env before reading it below.
// Variables that are already set (e.g. by the tests) are not overwritten.
dotenv.config({ path: path.join(SERVER_DIR, '.env'), quiet: true });

export const PORT = Number(process.env.PORT) || 4000;

// DB_FILE, USERS_FILE and UPLOADS_DIR can be overridden so the tests work on a throwaway copy.
export const DB_FILE = process.env.DB_FILE || path.join(SERVER_DIR, 'data', 'db.json');
export const USERS_FILE = process.env.USERS_FILE || path.join(SERVER_DIR, 'data', 'users.json');
export const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(SERVER_DIR, 'uploads');
export const SEED_FILE = path.join(SERVER_DIR, 'data', 'seed.json');
export const USERS_SEED_FILE = path.join(SERVER_DIR, 'data', 'users.seed.json');

/** Built React app (created by `npm run build`), served by Express in production. */
export const CLIENT_DIST = path.join(SERVER_DIR, '..', 'client', 'dist');

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
