import { Request, Response, NextFunction } from "express";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { normalizeEmail } from "../../utils/email";
import { queueEmail } from "../../queues/email.queue";
import { startSession } from "./auth.service";

// What we take from Google
interface GoogleUser {
  googleId: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

// Passport only talks to Google and hands us the profile.
// We do NOT use sessions. After this, we make our own cookies.
passport.use(
  new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: env.GOOGLE_CALLBACK_URL,
    },
    (accessToken, refreshToken, profile, done) => {
      const googleUser: GoogleUser = {
        googleId: profile.id,
        email: profile.emails?.[0]?.value ?? "",
        name: profile.displayName,
        emailVerified: String(profile._json.email_verified) === "true",
      };
      done(null, googleUser);
    }
  )
);

// Before sending the person to Google, we remember if they clicked "teacher" or "parent".
export function rememberGoogleRole(role: "TEACHER" | "PARENT") {
  return (req: Request, res: Response, next: NextFunction) => {
    res.cookie("googleRole", role, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 10 * 60 * 1000, // 10 minutes
    });
    next();
  };
}

export const startGoogle = passport.authenticate("google", { scope: ["profile", "email"], session: false });

export const finishGoogle = passport.authenticate("google", {
  session: false,
  failureRedirect: `${env.FRONTEND_URL}/login?error=google_failed`,
});

function backToLogin(res: Response, errorCode: string) {
  return res.redirect(`${env.FRONTEND_URL}/login?error=${errorCode}`);
}

// Runs after Google says "yes, this person is real"
export async function googleCallback(req: Request, res: Response) {
  const google = req.user as unknown as GoogleUser;
  const role = req.cookies.googleRole === "PARENT" ? "PARENT" : "TEACHER";
  res.clearCookie("googleRole");

  if (!google.email || !google.emailVerified) {
    return backToLogin(res, "google_email_not_verified");
  }

  const email = normalizeEmail(google.email);
  let user = await prisma.user.findUnique({ where: { email } });

  if (role === "PARENT") {
    // Parents cannot sign up. Their email must already be added by a teacher.
    if (!user || user.role !== "PARENT") {
      return backToLogin(res, "parent_not_registered");
    }
  }

  if (role === "TEACHER") {
    if (user && user.role !== "TEACHER") {
      return backToLogin(res, "wrong_role");
    }

    // First time with Google: create the teacher and their tuition.
    if (!user) {
      user = await prisma.$transaction(async (tx) => {
        const tuition = await tx.tuition.create({ data: { name: `${google.name}'s Tuition` } });
        return tx.user.create({
          data: {
            name: google.name,
            email,
            googleId: google.googleId,
            role: "TEACHER",
            status: "ACTIVE",
            emailVerified: true,
            tuitionId: tuition.id,
          },
        });
      });

      await queueEmail({ type: "WELCOME", to: user.email, name: user.name, link: `${env.FRONTEND_URL}/dashboard` });
    }
  }

  if (user!.status === "INACTIVE") {
    return backToLogin(res, "account_inactive");
  }

  // Google proved the email is theirs, so an invited parent becomes active.
  const updated = await prisma.user.update({
    where: { id: user!.id },
    data: {
      googleId: google.googleId,
      emailVerified: true,
      status: user!.status === "INVITED" ? "ACTIVE" : user!.status,
    },
  });

  await startSession(res, updated.id);
  res.redirect(`${env.FRONTEND_URL}/dashboard`);
}
