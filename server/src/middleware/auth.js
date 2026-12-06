import { getSession } from '../auth/sessions.js';
import { findUserById, toPublicUser } from '../users.js';

/** The token from an "Authorization: Bearer <token>" header, or '' when there is none. */
export function bearerToken(req) {
  const header = req.get('authorization') || '';
  return header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
}

/**
 * Runs on every /api request. Sets req.user (the public user shape) when the
 * request carries a valid token. Otherwise req.user stays undefined: it never
 * answers with an error itself, because most routes are open to everyone.
 */
export async function attachUser(req, res, next) {
  const token = bearerToken(req);
  const session = token ? getSession(token) : null;
  // The user may have been removed since the session started (e.g. after `npm run seed`).
  const user = session ? await findUserById(session.userId) : undefined;
  if (user) req.user = toPublicUser(user);
  next();
}

/** Lets only signed-in users through (401 otherwise). */
export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in' });
  next();
}

/** Lets only city staff through: 401 when not signed in, 403 for residents. */
export function requireStaff(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in' });
  if (req.user.role !== 'staff') return res.status(403).json({ error: 'City staff only' });
  next();
}
