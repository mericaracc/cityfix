// Puts the app back to the start of the demo with only the seed photos.
// The running server has its own write queue, so a reset during a write could be lost
// or delete a photo that is being saved. That is why the server must be stopped first.
import 'dotenv/config';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { connect } from 'node:net';
import { join } from 'node:path';
import { defaultDbFile } from '../src/store.js';
import { defaultUploadsDir } from '../src/uploads.js';
import { seedDatabase } from './seed.js';

// True when something already listens on the API port (the CityFix server).
function serverIsRunning(port) {
  return new Promise(resolve => {
    const socket = connect(port, '127.0.0.1');
    socket.once('connect', () => { socket.end(); resolve(true); });
    socket.once('error', () => resolve(false));
  });
}

if (await serverIsRunning(Number(process.env.PORT) || 4000)) {
  console.error('Stop the server first (Ctrl+C), then run npm run demo:reset again.');
  process.exit(1);
}

// Clear old uploads first so we don't delete the freshly copied demo photos.
await mkdir(defaultUploadsDir, { recursive: true });
let removed = 0;
for (const name of await readdir(defaultUploadsDir)) {
  if (name === '.gitkeep') continue;
  await rm(join(defaultUploadsDir, name), { force: true });
  removed++;
}

await seedDatabase(defaultDbFile, defaultUploadsDir);

console.log(`Demo reset: 16 seed reports restored, ${removed} uploaded photo(s) removed.`);
console.log('Start the server again with npm run dev. Old sign-ins ended when the server stopped.');
