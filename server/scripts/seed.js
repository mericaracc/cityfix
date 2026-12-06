// Resets the database to the demo data: issues from data/seed.json (dates moved up to today)
// and the demo accounts from data/users.seed.json.
import { DB_FILE, USERS_FILE } from '../src/config.js';
import { resetToSeed } from '../src/store.js';

await resetToSeed();
console.log(`Database reset from seed data: ${DB_FILE} and ${USERS_FILE}`);
