import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { demo } from '../config.ts';
import { createTables } from './schema.ts';

export const testing = process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
const filename = testing ? 'cityfix-test.db' : demo ? 'cityfix-demo.db' : 'cityfix.db';
const file = new URL('../../data/' + filename, import.meta.url);
export const db = new Database(fileURLToPath(file));
createTables(db);
