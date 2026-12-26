// Puts the app back to the start of the demo with only the seed photos.
// A reset while the server runs could delete a photo that is being saved,
// so the server must be stopped first.
import 'dotenv/config';
import { demo, port } from '../src/config.ts';
import { readdir, rm } from 'node:fs/promises';
import { connect } from 'node:net';
import { basename, join } from 'node:path';
import { defaultUploadsDir } from '../src/uploads/photoStorage.ts';
import { seedDatabase } from './seed.ts';

// True when something already listens on the API port (the CityFix server).
function serverIsRunning(port: number) {
  return new Promise<boolean>((resolve, reject) => {
    const socket = connect(port, '127.0.0.1');
    socket.once('connect', () => { socket.end(); resolve(true); });
    socket.once('error', error => {
      if ('code' in error && error.code === 'ECONNREFUSED') resolve(false);
      else reject(error);
    });
  });
}

if (!demo) throw new Error('Use npm run demo:reset to reset only the presentation database');
if (await serverIsRunning(port)) {
  console.error('Stop the server first (Ctrl+C), then run npm run demo:reset again.');
  process.exit(1);
}

const keep = new Set(['.gitkeep']);
const reports = await seedDatabase();
for (const report of reports) {
  if (report.photo) keep.add(basename(report.photo));
  if (report.afterPhoto) keep.add(basename(report.afterPhoto));
}

let removed = 0;
for (const name of await readdir(defaultUploadsDir)) {
  if (keep.has(name)) continue;
  await rm(join(defaultUploadsDir, name), { force: true });
  removed++;
}

console.log(`Demo reset: 16 seed reports restored, ${removed} uploaded photo(s) removed.`);
console.log('Start the server again with npm run demo. Old sign-ins ended when the server stopped.');
