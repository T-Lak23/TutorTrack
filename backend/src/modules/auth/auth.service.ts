import { Response } from "express";
import { TokenPurpose } from "../../generated/prisma/client";
import { prisma } from "../../config/prisma";
import { REFRESH_TOKEN_DAYS } from "../../config/constants";
import { AppError } from "../../utils/AppError";
import { addDays, addHours } from "../../utils/dates";
import {
  createAccessToken,
  createRandomToken,
  hashToken,
} from "../../utils/tokens";
import { setAuthCookies } from "../../utils/cookies";

// Logs the user in: makes both tokens, saves the refresh token hash, sets the cookies.
export async function startSession(res: Response, userId: string) {
  const accessToken = createAccessToken(userId);
  const refreshToken = createRandomToken();

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken), // only the hash is saved
      expiresAt: addDays(REFRESH_TOKEN_DAYS),
    },
  });

  setAuthCookies(res, accessToken, refreshToken);
}

// Logs the user out everywhere
export async function revokeAllRefreshTokens(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// Makes a link token for an email (verify, invite, reset).
// Older unused tokens of the same kind are cancelled, so only the newest link works.
export async function createVerificationToken(
  userId: string,
  purpose: TokenPurpose,
  validHours: number,
) {
  await prisma.verificationToken.updateMany({
    where: { userId, purpose, usedAt: null },
    data: { usedAt: new Date() },
  });

  const rawToken = createRandomToken();
  await prisma.verificationToken.create({
    data: {
      userId,
      purpose,
      tokenHash: hashToken(rawToken),
      expiresAt: addHours(validHours),
    },
  });

  return rawToken; // goes into the email link. The database only has the hash.
}

// Finds a token from an email link and checks it is still good
export async function findValidToken(
  rawToken: string,
  purposes: TokenPurpose[],
) {
  const saved = await prisma.verificationToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: true },
  });

  const isBad =
    !saved ||
    !purposes.includes(saved.purpose) ||
    saved.usedAt !== null ||
    saved.expiresAt < new Date();
  if (isBad) {
    throw new AppError(400, "This link is not valid or has expired");
  }

  return saved;
}
