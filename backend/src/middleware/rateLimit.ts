import { Request, Response, NextFunction } from "express";
import { redis } from "../config/redis";
import { AppError } from "../utils/AppError";

// Example: rateLimit("login", 5, 60) = max 5 requests per minute, per IP, for the "login" group.
export function rateLimit(name: string, maxRequests: number, windowSeconds: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `ratelimit:${name}:${req.ip}`;

    const count = await redis.incr(key); // add 1 and give me the new number
    if (count === 1) {
      await redis.expire(key, windowSeconds); // first request starts the timer
    }

    if (count > maxRequests) {
      throw new AppError(429, "Too many requests. Please try again in a little while.");
    }
    next();
  };
}
