// Puts the app back to the start of the demo: fresh seed data and no uploaded photos.
// Safe to run while the server is running, because the store reads db.json on every request.
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { defaultDbFile } from '../src/store.js';
import { defaultUploadsDir } from '../src/uploads.js';
import { seedDatabase } from './seed.js';

await seedDatabase(defaultDbFile);

// Keep .gitkeep so the folder stays in git; delete every uploaded photo.
let removed = 0;
for (const name of await readdir(defaultUploadsDir)) {
  if (name === '.gitkeep') continue;
  await rm(join(defaultUploadsDir, name), { force: true });
  removed++;
}

console.log(`Demo reset: 16 seed reports restored, ${removed} uploaded photo(s) removed.`);
console.log('Signed-in browsers keep their session; sign out before the demo for a clean start.');
