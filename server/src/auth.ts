import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { CookieOptions, NextFunction, Response } from 'express';
import type { User } from './generated/prisma/client.ts';
import type { ApiRequest, PublicUser } from './types.ts';
import { prisma } from './db.ts';

const deriveKey = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;
const cookieName = 'cf_session';
const lifetime = 8 * 60 * 60 * 1000;

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64);
  return { passwordHash: key.toString('hex'), salt };
}

export async function verifyPassword(password: string, user: User | null) {
  // Do the same expensive work for unknown addresses to discourage enumeration.
  const key = await deriveKey(password, user?.salt ?? '0'.repeat(32), 64);
  // Demo supporters have no password and no valid scrypt key.
  if (!user || user.passwordHash === '!') return false;
  return timingSafeEqual(key, Buffer.from(user.passwordHash, 'hex'));
}

type UserProfile = Pick<User, 'id' | 'name' | 'email' | 'role' | 'createdAt'>;

export function publicUser({ id, name, email, role, createdAt }: UserProfile) {
  return { id, name, email, role, createdAt: createdAt.toISOString() };
}

// Fake accounts made in a hurry cannot push support counts or reopen other people's reports.
const minAccountAgeMs = 24 * 60 * 60 * 1000;
export const isNewAccount = (user: PublicUser) => Date.now() - Date.parse(user.createdAt) < minAccountAgeMs;
export const tooNewAccount = { error: 'New accounts can do this 24 hours after signing up' };

export function createSessions() {
  const sessions = new Map<string, { userId: string; expiresAt: number }>();
  const options: CookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  };

  function signIn(req: ApiRequest, res: Response, user: User) {
    sessions.delete(req.cookies[cookieName]);
    const now = Date.now();
    for (const [id, session] of sessions) {
      if (session.expiresAt <= now) sessions.delete(id);
    }
    const id = randomBytes(32).toString('hex');
    sessions.set(id, { userId: user.id, expiresAt: now + lifetime });
    res.cookie(cookieName, id, { ...options, maxAge: lifetime });
  }

  function signOut(req: ApiRequest, res: Response) {
    sessions.delete(req.cookies[cookieName]);
    res.clearCookie(cookieName, options);
  }

  async function loadUser(req: ApiRequest, _res: Response, next: NextFunction) {
    const id = req.cookies[cookieName];
    const session = sessions.get(id);
    if (!session || session.expiresAt <= Date.now()) {
      sessions.delete(id);
      return next();
    }
    try {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
      if (user) req.user = publicUser(user);
      next();
    } catch (error) {
      next(error);
    }
  }

  return { signIn, signOut, loadUser };
}

export function requireUser(req: ApiRequest, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Please sign in' });
  next();
}

export function requireResident(req: ApiRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'resident') {
    return res.status(403).json({ error: 'Staff accounts cannot report or support' });
  }
  next();
}

export function requireAdmin(req: ApiRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  next();
}
