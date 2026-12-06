import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// scrypt is deliberately slow, which makes guessing passwords from a stolen users.json expensive.
// promisify turns its callback API into one that returns a promise, so we can `await` it.
const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

/** Returns "<saltHex>:<hashHex>". A new random salt per user means equal passwords get different hashes. */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${hash.toString('hex')}`;
}

/** True when `password` produces the stored hash again with the stored salt. */
export async function verifyPassword(password, passwordHash) {
  const [salt, hashHex] = passwordHash.split(':');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, salt, KEY_LENGTH);
  // timingSafeEqual takes the same time however many bytes match, so the
  // response time does not reveal how close a guess was.
  return timingSafeEqual(actual, expected);
}
