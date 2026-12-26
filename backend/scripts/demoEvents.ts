import { fileURLToPath } from 'node:url';
import { db } from '../src/database/connection.ts';

// Use Sarajevo calendar days even when the server runs in a different time zone.
const examples = [
  { title: 'Centar park cleanup', meeting: 'Main park entrance · 10:00', days: 3, lat: 43.8588, lng: 18.4216 },
  { title: 'Ramp accessibility walk', meeting: 'Grbavica pedestrian crossing · 11:00', days: 6, lat: 43.8496, lng: 18.389 },
  { title: 'Neighborhood cleanup', meeting: 'Skenderija footbridge · 09:00', days: -7, lat: 43.8556, lng: 18.4136,
    result: { kg: 48, parks: 1, sites: 3, trees: 0, hours: 24 } },
  { title: 'Community tree planting', meeting: 'Otoka riverside path · 09:30', days: -14, lat: 43.849, lng: 18.365,
    result: { kg: 0, parks: 0, sites: 0, trees: 12, hours: 18 } },
];

export function addDemoEvents() {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
  const exists = db.prepare('SELECT 1 FROM activities WHERE title = ?');
  const insert = db.prepare(`INSERT INTO activities(title,meeting,day,finished,kg,parks,sites,trees,hours)
    VALUES (?,?,?,?,?,?,?,?,?)`);
  const point = db.prepare('INSERT INTO meetingPoints(activity,lat,lng) VALUES (?,?,?)');
  db.transaction(() => {
    for (const event of examples) {
      const title = '[Demo] ' + event.title;
      if (exists.get(title)) continue;
      const day = new Date(today);
      day.setUTCDate(day.getUTCDate() + event.days);
      const r = event.result;
      const row = insert.run(title, event.meeting, day.toISOString().slice(0, 10), Number(Boolean(r)),
        r?.kg ?? 0, r?.parks ?? 0, r?.sites ?? 0, r?.trees ?? 0, r?.hours ?? 0);
      point.run(row.lastInsertRowid, event.lat, event.lng);
    }
  })();
}

// Add examples to an existing local demo without resetting its users or reports.
if (process.argv[1] === fileURLToPath(import.meta.url)) addDemoEvents();
