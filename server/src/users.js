import { readUsers } from './store.js';

/** The user as sent to the browser: everything except the password hash and the creation date. */
export function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, municipality: user.municipality };
}

/** Returns the stored user with this id, or undefined. */
export async function findUserById(id) {
  return (await readUsers()).find((user) => user.id === id);
}
