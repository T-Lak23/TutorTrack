import Redis from "ioredis";
import { env } from "./env";

// Normal connection: cache, locks, rate limiting
export const redis = new Redis(env.REDIS_URL);

// BullMQ wants plain connection options, so we split the URL into pieces.
const redisUrl = new URL(env.REDIS_URL);
export const bullConnection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port || 6379),
  username: redisUrl.username || undefined,
  password: redisUrl.password || undefined,
  tls: redisUrl.protocol === "rediss:" ? {} : undefined,
};
