// Counts events per key inside a time window, in memory.
// Used for failed sign-ins and for new accounts. A restart clears it, which is
// acceptable for one small server; several servers would need a shared store.
export function createLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const counts = new Map<string, { count: number; expiresAt: number }>();

  function current(key: string, now = Date.now()) {
    const entry = counts.get(key);
    // An expired counter (scrypt can finish after the window ends) starts over.
    if (!entry || entry.expiresAt <= now) {
      counts.delete(key);
      return null;
    }
    return entry;
  }

  return {
    blocked: (key: string) => (current(key)?.count ?? 0) >= max,
    record(key: string) {
      // Keep the original deadline even if more events arrive.
      const entry = current(key) ?? { count: 0, expiresAt: Date.now() + windowMs };
      entry.count += 1;
      counts.set(key, entry);
    },
    clear: (key: string) => counts.delete(key),
    // Drop expired keys so the map cannot grow without limit.
    prune() {
      const now = Date.now();
      for (const key of counts.keys()) current(key, now);
    },
  };
}
