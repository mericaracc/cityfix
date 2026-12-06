import { randomBytes } from 'node:crypto';

const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Signed-in sessions: token -> { userId, expiresAt }.
 * Kept in memory only, so restarting the server signs everyone out (accepted for this project).
 */
const sessions = new Map();

/** Starts a session for the user and returns its token: 32 random bytes as hex, impossible to guess. */
export function createSession(userId) {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, { userId, expiresAt: Date.now() + SESSION_LIFETIME_MS });
  return token;
}

/** Returns the session for a token, or null when it is unknown or expired (expired ones are removed). */
export function getSession(token) {
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

/** Forgets the token (sign out). Unknown tokens are ignored. */
export function deleteSession(token) {
  sessions.delete(token);
}
