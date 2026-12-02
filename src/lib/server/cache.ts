import "server-only";

type Entry<T> = { value: T; expires: number };

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

/**
 * Tiny in-memory TTL cache with request de-duplication.
 * Keeps us well within the free data providers' rate limits.
 */
export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && hit.expires > Date.now()) return hit.value;

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const p = fn()
    .then((value) => {
      store.set(key, { value, expires: Date.now() + ttlMs });
      if (store.size > 2000) {
        // crude eviction of expired entries
        const now = Date.now();
        for (const [k, v] of store) if (v.expires < now) store.delete(k);
      }
      return value;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, p);
  return p;
}
