import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { hashPassword, verifyPassword } from '../auth/passwords.js';
import { createSession, deleteSession } from '../auth/sessions.js';
import { bearerToken, requireUser } from '../middleware/auth.js';
import { readUsers, updateUsers } from '../store.js';
import { toPublicUser } from '../users.js';
import { parseLoginInput, parseRegisterInput } from '../validation.js';

export const authRouter = Router();

/** Starts a session and builds the { token, user } answer of register and login. */
function signedIn(user) {
  return { token: createSession(user.id), user: toPublicUser(user) };
}

// POST /api/auth/register: new accounts are always residents; staff accounts come from the seed.
authRouter.post('/register', async (req, res) => {
  const { name, email, password } = parseRegisterInput(req.body);
  // Hash before entering the write queue: scrypt is slow and must not hold up other writes.
  const passwordHash = await hashPassword(password);

  const user = await updateUsers((users) => {
    // Checked inside the queue, so two sign-ups with the same email cannot both succeed.
    if (users.some((item) => item.email === email)) return null;
    const newUser = {
      id: randomUUID(),
      name,
      email,
      role: 'resident',
      municipality: null,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    return newUser;
  });
  if (!user) return res.status(409).json({ error: 'An account with this email already exists' });
  res.status(201).json(signedIn(user));
});

// POST /api/auth/login
authRouter.post('/login', async (req, res) => {
  const { email, password } = parseLoginInput(req.body);
  const user = (await readUsers()).find((item) => item.email === email);
  // The same answer for an unknown email and a wrong password, so nobody can
  // find out which emails have an account by trying to sign in.
  if (!user || !password || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  res.json(signedIn(user));
});

// GET /api/auth/me: who is signed in with this token (the client calls it on page load).
authRouter.get('/me', requireUser, (req, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/logout: forgets the token, so it no longer works.
authRouter.post('/logout', (req, res) => {
  deleteSession(bearerToken(req));
  res.status(204).end();
});
