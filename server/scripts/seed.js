// Resets the database to the demo data in data/seed.json, with dates moved up to today.
import { DB_FILE } from '../src/config.js';
import { resetToSeed } from '../src/store.js';

await resetToSeed();
console.log(`Database reset from seed data: ${DB_FILE}`);
