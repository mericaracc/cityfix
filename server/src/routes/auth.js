import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { addUser, readJson } from '../store.js';
import { hashPassword, publicUser, verifyPassword } from '../auth.js';
import { createLimiter } from '../limiter.js';
import { loginError, normalizeEmail, registrationError, trimmed } from '../validation.js';

const minute = 60 * 1000;
const lockout = { error: 'Too many failed attempts. Please try again later' };
const tooManyAccounts = { error: 'Too many new accounts from this network. Please try again later' };

export function authRoutes(dbFile, sessions) {
  const router = Router();
  // Failed sign-ins are counted per email *and* network address. Counting by email
  // alone let anyone lock a victim out by typing wrong passwords for their address.
  const failedPair = createLimiter({ max: 5, windowMs: 15 * minute });
  // One network guessing many different accounts is stopped here.
  const failedNetwork = createLimiter({ max: 20, windowMs: 15 * minute });
  // Makes mass-producing fake accounts slow (3 per address per hour).
  const newAccounts = createLimiter({ max: 3, windowMs: 60 * minute });

  const pairKey = (req, email) => `${req.ip}|${email}`;
  const isLocked = (req, email) => failedPair.blocked(pairKey(req, email)) || failedNetwork.blocked(req.ip);
  function recordFailure(req, email) {
    failedPair.record(pairKey(req, email));
    failedNetwork.record(req.ip);
  }

  router.post('/register', async (req, res, next) => {
    const name = trimmed(req.body.name);
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;
    const error = registrationError(name, email, password);
    if (error) return res.status(400).json({ error });
    newAccounts.prune();
    if (newAccounts.blocked(req.ip)) return res.status(429).json(tooManyAccounts);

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
      newAccounts.record(req.ip);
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

    failedPair.prune();
    failedNetwork.prune();
    if (isLocked(req, email)) return res.status(429).json(lockout);

    try {
      const { users } = await readJson(dbFile);
      const user = users.find(user => user.email === email);
      const valid = await verifyPassword(password, user);
      // Other attempts may have finished while scrypt was running.
      if (isLocked(req, email)) return res.status(429).json(lockout);
      if (!valid) {
        recordFailure(req, email);
        return res.status(401).json({ error: 'Email or password is incorrect' });
      }
      if (user.role !== portal) {
        recordFailure(req, email);
        return res.status(403).json({ error: 'This account cannot sign in here' });
      }
      failedPair.clear(pairKey(req, email));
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
