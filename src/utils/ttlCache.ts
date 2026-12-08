interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
/**
 * Keys include request-controlled values (cookie branch id, slugs, search
 * terms), so the cache must be bounded or a loop of random URLs would grow
 * the Node heap until the server crashes.
 */
export const DEFAULT_CACHE_MAX_ENTRIES = 500;

// In-memory LRU: on the server it's one process (Node standalone adapter) so
// entries are shared across every visitor's request until they expire; on the
// client it's scoped to the tab's module instance. Expired entries are kept
// (until evicted) so getStale can serve them when the backend is down.
export function createTtlCache<T>(
  ttlMs: number = DEFAULT_CACHE_TTL_MS,
  maxEntries: number = DEFAULT_CACHE_MAX_ENTRIES,
) {
  const store = new Map<string, CacheEntry<T>>();

  const touch = (key: string, entry: CacheEntry<T>) => {
    store.delete(key);
    store.set(key, entry);
  };

  return {
    get(key: string): T | undefined {
      const entry = store.get(key);
      if (!entry || entry.expiresAt <= Date.now()) return undefined;
      touch(key, entry);
      return entry.data;
    },
    getStale(key: string): T | undefined {
      return store.get(key)?.data;
    },
    set(key: string, data: T): void {
      touch(key, { data, expiresAt: Date.now() + ttlMs });
      while (store.size > maxEntries) {
        const oldest = store.keys().next().value;
        if (oldest === undefined) break;
        store.delete(oldest);
      }
    },
  };
}
