import { randomInt } from 'node:crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** Returns a code like "CF-7K2QXA" that no existing issue uses yet. */
export function createTrackingCode(issues) {
  const usedCodes = new Set(issues.map((issue) => issue.trackingCode));
  let code;
  do {
    const characters = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]);
    code = `CF-${characters.join('')}`;
  } while (usedCodes.has(code));
  return code;
}
