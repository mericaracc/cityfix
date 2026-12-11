import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const defaultDbFile = fileURLToPath(new URL('../data/db.json', import.meta.url));
export const seedFile = fileURLToPath(new URL('../data/seed.json', import.meta.url));

export async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

let writes = Promise.resolve();

function enqueue(task) {
  const result = writes.then(task);
  // The caller still sees the error, but later writes can proceed.
  writes = result.catch(() => {});
  return result;
}

async function save(file, data) {
  // Readers should only see complete versions of the database.
  if (file instanceof URL) file = fileURLToPath(file);
  const temporary = file + '.tmp';
  await writeFile(temporary, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  await rename(temporary, file);
}

export function replaceDatabase(file, data) {
  return enqueue(() => save(file, data));
}

export function addUser(file, user) {
  // Check uniqueness inside the queue so simultaneous registrations cannot race.
  return enqueue(async () => {
    const data = await readJson(file);
    if (data.users.some(existing => existing.email === user.email)) return false;
    data.users.push(user);
    await save(file, data);
    return true;
  });
}
