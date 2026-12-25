import { redis } from "../config/redis";

// ---------- Lock ----------
// "SET key value NX EX 30" means: set it only if it does not exist, and delete it after 30 seconds.
// The first caller gets "OK" (lock taken). Everyone else gets null (lock busy).
export async function getLock(key: string, seconds: number) {
  const result = await redis.set(key, "1", "EX", seconds, "NX");
  return result === "OK";
}

export async function releaseLock(key: string) {
  await redis.del(key);
}

// ---------- Cache ----------
export async function getCache<T>(key: string): Promise<T | null> {
  const text = await redis.get(key);
  if (!text) return null;
  return JSON.parse(text) as T;
}

export async function setCache(key: string, value: unknown, seconds: number) {
  await redis.set(key, JSON.stringify(value), "EX", seconds);
}

export async function deleteCache(key: string) {
  await redis.del(key);
}
