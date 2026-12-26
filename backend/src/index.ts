import 'dotenv/config';
import { createApp } from './app.ts';
import { demo, host, port } from './config.ts';
import { db } from './database/connection.ts';

// A rehearsal can be resumed. Only demo:reset replaces existing presentation data.
if (demo && !db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
  const { seedDatabase } = await import('../scripts/seed.ts');
  await seedDatabase();
}

createApp().listen(port, host, () => {
  console.log(`CityFix API listening on http://${host}:${port}`);
});
