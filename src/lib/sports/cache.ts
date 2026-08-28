/**
 * Cache layer (§35). Memory is always L1. When REDIS_URL is configured and
 * the `ioredis` package is installed, Redis acts as a shared L2. Failure to
 * reach Redis degrades silently to memory-only caching.
 */

type Entry = { value: string; expiresAt: number };

const memory = new Map<string, Entry>();
let redis: unknown | null = null;
let redisAttempted = false;

async function tryRedis(): Promise<{
  get(k: string): Promise<string | null>;
  set(k: string, v: string, ttl: number): Promise<void>;
} | null> {
  if (redisAttempted) return redis as never;
  redisAttempted = true;
  if (!process.env.REDIS_URL) return null;
  try {
    const mod = await import("ioredis");
    const Client = mod.default;
    const client = new Client(process.env.REDIS_URL, {
      maxRetriesPerRequest: 2,
      lazyConnect: false,
    });
    client.on("error", () => {/* degrade silently */});
    redis = {
      async get(k: string) {
        return await client.get(k);
      },
      async set(k: string, v: string, ttl: number) {
        await client.set(k, v, "EX", ttl);
      },
    };
  } catch {
    redis = null;
  }
  return redis as never;
}

function memGet<T>(key: string): T | null {
  const e = memory.get(key);
  if (!e) return null;
  if (e.expiresAt < Date.now()) {
    memory.delete(key);
    return null;
  }
  return JSON.parse(e.value) as T;
}

function memSet(key: string, value: unknown, ttlSeconds: number): void {
  // simple size guard
  if (memory.size > 5000) memory.clear();
  memory.set(key, {
    value: JSON.stringify(value),
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

/** Read-through cached loader. */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<T> {
  const l1 = memGet<T>(key);
  if (l1 !== null) return l1;

  const r = await tryRedis();
  if (r) {
    try {
      const raw = await r.get(`betiq:${key}`);
      if (raw) {
        const val = JSON.parse(raw) as T;
        memSet(key, val, Math.min(ttlSeconds, 60));
        return val;
      }
    } catch {
      /* fall through to loader */
    }
  }

  const value = await loader();
  memSet(key, value, ttlSeconds);
  if (r) {
    try {
      await r.set(`betiq:${key}`, JSON.stringify(value), ttlSeconds);
    } catch {
      /* non-fatal */
    }
  }
  return value;
}

export function invalidate(prefix: string): void {
  for (const k of memory.keys()) if (k.startsWith(prefix)) memory.delete(k);
}
