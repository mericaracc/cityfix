import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { readJson } from './store.js';

const deriveKey = promisify(scrypt);
const cookieName = 'cf_session';
const lifetime = 8 * 60 * 60 * 1000;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64);
  return { passwordHash: key.toString('hex'), salt };
}

export async function verifyPassword(password, user) {
  // Do the same expensive work for unknown addresses to discourage enumeration.
  const key = await deriveKey(password, user?.salt ?? '0'.repeat(32), 64);
  return Boolean(user) && timingSafeEqual(key, Buffer.from(user.passwordHash, 'hex'));
}

export function publicUser({ id, name, email, role, createdAt }) {
  return { id, name, email, role, createdAt };
}

// Fake accounts made in a hurry cannot push support counts or reopen other people's reports.
export const minAccountAgeMs = 24 * 60 * 60 * 1000;
export const isNewAccount = user => Date.now() - Date.parse(user.createdAt) < minAccountAgeMs;
export const tooNewAccount = { error: 'New accounts can do this 24 hours after signing up' };

export function createSessions(dbFile) {
  const sessions = new Map();
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  };

  function signIn(req, res, user) {
    sessions.delete(req.cookies[cookieName]);
    const now = Date.now();
    for (const [id, session] of sessions) {
      if (session.expiresAt <= now) sessions.delete(id);
    }
    const id = randomBytes(32).toString('hex');
    sessions.set(id, { userId: user.id, expiresAt: now + lifetime });
    res.cookie(cookieName, id, { ...options, maxAge: lifetime });
  }

  function signOut(req, res) {
    sessions.delete(req.cookies[cookieName]);
    res.clearCookie(cookieName, options);
  }

  async function loadUser(req, res, next) {
    const id = req.cookies[cookieName];
    const session = sessions.get(id);
    if (!session || session.expiresAt <= Date.now()) {
      sessions.delete(id);
      return next();
    }
    try {
      const { users } = await readJson(dbFile);
      const user = users.find(user => user.id === session.userId);
      if (user) req.user = publicUser(user);
      next();
    } catch (error) {
      next(error);
    }
  }

  return { signIn, signOut, loadUser };
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in' });
  next();
}

export function requireResident(req, res, next) {
  if (req.user.role !== 'resident') {
    return res.status(403).json({ error: 'Staff accounts cannot report or support' });
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  next();
}
