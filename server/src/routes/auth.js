import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { addUser, readJson } from '../store.js';
import { hashPassword, publicUser, verifyPassword } from '../auth.js';
import { loginError, normalizeEmail, registrationError } from '../validation.js';

const windowMs = 15 * 60 * 1000;
const lockout = { error: 'Too many failed attempts. Please try again later' };

export function authRoutes(dbFile, sessions) {
  const router = Router();
  const failures = new Map();

  function recordFailure(email) {
    // Keep the original deadline even if more attempts arrive.
    // An expired counter (scrypt can finish after the window ends) starts over.
    let attempt = failures.get(email);
    if (!attempt || attempt.expiresAt <= Date.now()) {
      attempt = { count: 0, expiresAt: Date.now() + windowMs };
    }
    attempt.count += 1;
    failures.set(email, attempt);
  }

  router.post('/register', async (req, res, next) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;
    const error = registrationError(name, email, password);
    if (error) return res.status(400).json({ error });

    try {
      const user = {
        id: randomUUID(),
        name,
        email,
        role: 'resident',
        ...await hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      if (!await addUser(dbFile, user)) {
        return res.status(409).json({ error: 'Email is already registered' });
      }
      sessions.signIn(req, res, user);
      res.status(201).json({ user: publicUser(user) });
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req, res, next) => {
    const email = normalizeEmail(req.body.email);
    const { password, portal } = req.body;
    const error = loginError(email, password, portal);
    if (error) return res.status(400).json({ error });

    const now = Date.now();
    for (const [address, attempt] of failures) {
      if (attempt.expiresAt <= now) failures.delete(address);
    }
    if (failures.get(email)?.count >= 5) return res.status(429).json(lockout);

    try {
      const { users } = await readJson(dbFile);
      const user = users.find(user => user.email === email);
      const valid = await verifyPassword(password, user);
      // Other attempts may have finished while scrypt was running.
      if (failures.get(email)?.count >= 5) return res.status(429).json(lockout);
      if (!valid) {
        recordFailure(email);
        return res.status(401).json({ error: 'Email or password is incorrect' });
      }
      if (user.role !== portal) {
        recordFailure(email);
        return res.status(403).json({ error: 'This account cannot sign in here' });
      }
      failures.delete(email);
      sessions.signIn(req, res, user);
      res.json({ user: publicUser(user) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', sessions.loadUser, (req, res) => {
    res.json({ user: req.user ?? null });
  });

  router.post('/logout', (req, res) => {
    sessions.signOut(req, res);
    res.sendStatus(204);
  });

  return router;
}
