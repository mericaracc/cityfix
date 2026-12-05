import { ADMIN_TOKEN } from '../config.js';

/**
 * Lets the request through only if the `x-admin-token` header matches ADMIN_TOKEN.
 * If no token is configured, every admin request is refused.
 */
export function requireAdmin(req, res, next) {
  const token = req.get('x-admin-token');
  if (!ADMIN_TOKEN || token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Invalid or missing admin token' });
  }
  next();
}
