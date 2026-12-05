// Resets the database to the demo data: copies data/seed.json over data/db.json.
import '../src/env.js';
import { DB_FILE } from '../src/config.js';
import { resetToSeed } from '../src/store.js';

await resetToSeed();
console.log(`Database reset from seed data: ${DB_FILE}`);
