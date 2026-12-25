import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { rateLimit } from "../../middleware/rateLimit";
import {
  emailSchema,
  loginSchema,
  setPasswordSchema,
  signupSchema,
  tokenSchema,
} from "./auth.schema";
import {
  forgotPassword,
  login,
  logout,
  me,
  refresh,
  resendVerification,
  setPassword,
  signup,
  verifyEmail,
} from "./auth.controller";
import { finishGoogle, googleCallback, rememberGoogleRole, startGoogle } from "./google";

const router = Router();

router.post("/signup", rateLimit("signup", 5, 600), validate(signupSchema), signup);
router.post("/verify-email", validate(tokenSchema), verifyEmail);
router.post("/resend-verification", rateLimit("resend", 5, 600), validate(emailSchema), resendVerification);

router.post("/login", rateLimit("login", 10, 60), validate(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

router.post("/set-password", rateLimit("set-password", 10, 600), validate(setPasswordSchema), setPassword);
router.post("/forgot-password", rateLimit("forgot", 5, 600), validate(emailSchema), forgotPassword);

// Google login (no sessions). One start route per role, one shared callback.
router.get("/google/teacher", rememberGoogleRole("TEACHER"), startGoogle);
router.get("/google/parent", rememberGoogleRole("PARENT"), startGoogle);
router.get("/google/callback", finishGoogle, googleCallback);

export default router;
