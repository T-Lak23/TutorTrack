import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { EMAIL_VERIFY_HOURS, PASSWORD_RESET_HOURS, REFRESH_GRACE_SECONDS } from "../../config/constants";
import { AppError } from "../../utils/AppError";
import { normalizeEmail } from "../../utils/email";
import { hashToken } from "../../utils/tokens";
import { clearAuthCookies } from "../../utils/cookies";
import { getLock } from "../../lib/redisTools";
import { queueEmail } from "../../queues/email.queue";
import { createVerificationToken, findValidToken, revokeAllRefreshTokens, startSession } from "./auth.service";

// ---------------------------------------------------------------
// Teacher signup (students and parents never sign up, teachers invite them)
// ---------------------------------------------------------------
export async function signup(req: Request, res: Response) {
  const { name, tuitionName, password } = req.body;
  const email = normalizeEmail(req.body.email);

  const alreadyThere = await prisma.user.findUnique({ where: { email } });
  if (alreadyThere) {
    throw new AppError(409, "This email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // Create the tuition and the teacher together. Both are saved, or none.
  const teacher = await prisma.$transaction(async (tx) => {
    const tuition = await tx.tuition.create({ data: { name: tuitionName } });
    return tx.user.create({
      data: { name, email, passwordHash, role: "TEACHER", status: "ACTIVE", tuitionId: tuition.id },
    });
  });

  const token = await createVerificationToken(teacher.id, "EMAIL_VERIFY", EMAIL_VERIFY_HOURS);
  await queueEmail({
    type: "VERIFY_EMAIL",
    to: teacher.email,
    name: teacher.name,
    link: `${env.FRONTEND_URL}/verify-email?token=${token}`,
  });

  res.status(201).json({ message: "Account created. Please check your email to verify it." });
}

// ---------------------------------------------------------------
// Verify email
// ---------------------------------------------------------------
export async function verifyEmail(req: Request, res: Response) {
  const saved = await findValidToken(req.body.token, ["EMAIL_VERIFY"]);

  await prisma.$transaction([
    prisma.user.update({ where: { id: saved.userId }, data: { emailVerified: true } }),
    prisma.verificationToken.update({ where: { id: saved.id }, data: { usedAt: new Date() } }),
  ]);

  await queueEmail({
    type: "WELCOME",
    to: saved.user.email,
    name: saved.user.name,
    link: `${env.FRONTEND_URL}/dashboard`,
  });

  res.json({ message: "Email verified. You can log in now." });
}

// ---------------------------------------------------------------
// Resend verification email (rate limit on the route + a lock here)
// ---------------------------------------------------------------
export async function resendVerification(req: Request, res: Response) {
  const email = normalizeEmail(req.body.email);

  // Lock: only one resend per email every 60 seconds, even if the button is clicked 10 times.
  const gotLock = await getLock(`lock:resend-verification:${email}`, 60);
  if (!gotLock) {
    throw new AppError(429, "Please wait 60 seconds before asking for another email");
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (user && user.role === "TEACHER" && !user.emailVerified) {
    const token = await createVerificationToken(user.id, "EMAIL_VERIFY", EMAIL_VERIFY_HOURS);
    await queueEmail({
      type: "VERIFY_EMAIL",
      to: user.email,
      name: user.name,
      link: `${env.FRONTEND_URL}/verify-email?token=${token}`,
    });
  }

  // Same answer whether the email exists or not, so nobody can use this to find out who is registered.
  res.json({ message: "If this email needs verification, we sent a new link." });
}

// ---------------------------------------------------------------
// Login
// ---------------------------------------------------------------
export async function login(req: Request, res: Response) {
  const email = normalizeEmail(req.body.email);
  const user = await prisma.user.findUnique({ where: { email } });

  // Students who were not given a password yet have no passwordHash, so they cannot log in.
  if (!user || !user.passwordHash) {
    throw new AppError(401, "Wrong email or password");
  }

  const passwordIsRight = await bcrypt.compare(req.body.password, user.passwordHash);
  if (!passwordIsRight) {
    throw new AppError(401, "Wrong email or password");
  }

  if (user.status === "INACTIVE") {
    throw new AppError(403, "Your account is inactive. Please contact your tuition teacher.", "ACCOUNT_INACTIVE");
  }
  if (!user.emailVerified) {
    throw new AppError(403, "Please verify your email first", "EMAIL_NOT_VERIFIED");
  }

  await startSession(res, user.id);
  res.json({ message: "Logged in" });
}

// ---------------------------------------------------------------
// Refresh: swap the old refresh token for a brand new one (rotation)
// ---------------------------------------------------------------
export async function refresh(req: Request, res: Response) {
  const rawToken = req.cookies.refreshToken;
  if (!rawToken) {
    throw new AppError(401, "Please log in", "NOT_LOGGED_IN");
  }

  const saved = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: true },
  });

  if (!saved) {
    clearAuthCookies(res);
    throw new AppError(401, "Please log in", "NOT_LOGGED_IN");
  }

  // This token was already used. Two possible reasons:
  if (saved.revokedAt) {
    const secondsAgo = (Date.now() - saved.revokedAt.getTime()) / 1000;

    // 1) Two browser tabs refreshed at the same moment. Harmless.
    if (secondsAgo < REFRESH_GRACE_SECONDS) {
      throw new AppError(401, "Session was just refreshed. Try again.", "REFRESH_RACE");
    }

    // 2) Someone used an old token much later. It may be stolen, so log out every device.
    await revokeAllRefreshTokens(saved.userId);
    clearAuthCookies(res);
    throw new AppError(401, "Your session was not safe. Please log in again.", "TOKEN_REUSED");
  }

  if (saved.expiresAt < new Date()) {
    clearAuthCookies(res);
    throw new AppError(401, "Session expired. Please log in again.", "NOT_LOGGED_IN");
  }

  if (saved.user.status === "INACTIVE") {
    clearAuthCookies(res);
    throw new AppError(403, "Your account is inactive. Please contact your tuition teacher.", "ACCOUNT_INACTIVE");
  }

  // Rotation: the old token is marked as used, and a new one is created.
  await prisma.refreshToken.update({
    where: { id: saved.id },
    data: { revokedAt: new Date(), lastUsedAt: new Date() },
  });
  await startSession(res, saved.userId);

  res.json({ message: "Session refreshed" });
}

// ---------------------------------------------------------------
// Logout
// ---------------------------------------------------------------
export async function logout(req: Request, res: Response) {
  const rawToken = req.cookies.refreshToken;

  if (rawToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  clearAuthCookies(res);
  res.json({ message: "Logged out" });
}

// ---------------------------------------------------------------
// Who am I?
// ---------------------------------------------------------------
export async function me(req: Request, res: Response) {
  res.json({ user: req.authUser });
}

// ---------------------------------------------------------------
// Set password. One route for three email links:
// student invite, parent invite, and "forgot password".
// ---------------------------------------------------------------
export async function setPassword(req: Request, res: Response) {
  const saved = await findValidToken(req.body.token, ["SET_PASSWORD", "PARENT_INVITE", "PASSWORD_RESET"]);
  const passwordHash = await bcrypt.hash(req.body.password, 10);

  // A paused (INACTIVE) student must stay paused, even after a password reset.
  const newStatus = saved.user.status === "INVITED" ? "ACTIVE" : saved.user.status;

  await prisma.$transaction([
    prisma.user.update({
      where: { id: saved.userId },
      data: { passwordHash, status: newStatus, emailVerified: true },
    }),
    prisma.verificationToken.update({ where: { id: saved.id }, data: { usedAt: new Date() } }),
  ]);

  // New password = log out everywhere else
  await revokeAllRefreshTokens(saved.userId);

  res.json({ message: "Password saved. You can log in now." });
}

// ---------------------------------------------------------------
// Forgot password
// ---------------------------------------------------------------
export async function forgotPassword(req: Request, res: Response) {
  const email = normalizeEmail(req.body.email);

  const gotLock = await getLock(`lock:forgot-password:${email}`, 60);
  if (!gotLock) {
    throw new AppError(429, "Please wait 60 seconds before asking again");
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (user && user.passwordHash && user.status !== "INACTIVE") {
    const token = await createVerificationToken(user.id, "PASSWORD_RESET", PASSWORD_RESET_HOURS);
    await queueEmail({
      type: "PASSWORD_RESET",
      to: user.email,
      name: user.name,
      link: `${env.FRONTEND_URL}/set-password?type=reset&token=${token}`,
    });
  }

  res.json({ message: "If this email is registered, we sent a reset link." });
}
