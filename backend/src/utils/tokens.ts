import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { ACCESS_TOKEN_MINUTES } from "../config/constants";

// ---------- Access token (JWT, short life) ----------
export function createAccessToken(userId: string) {
  return jwt.sign({ userId }, env.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_MINUTES * 60, // seconds
  });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as { userId: string };
}

// ---------- Random tokens (refresh token, email links) ----------
// 32 random bytes = 64 hex characters. Impossible to guess.
export function createRandomToken() {
  return crypto.randomBytes(32).toString("hex");
}

// We store only the hash in the database. If the DB leaks, the hashes are useless.
export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
