import { Response } from "express";
import { env } from "../config/env";
import { REFRESH_TOKEN_DAYS } from "../config/constants";

const baseOptions = {
  httpOnly: true, // JavaScript in the browser cannot read these cookies
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
};

const sevenDays = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
) {
  // The cookie lives 7 days, but the JWT inside it dies after 15 minutes.
  // That way the server can tell "expired" (go refresh) from "never logged in".
  res.cookie("accessToken", accessToken, {
    ...baseOptions,
    path: "/",
    maxAge: sevenDays,
  });

  // The refresh cookie is only sent to /api/auth/* routes, nowhere else.
  res.cookie("refreshToken", refreshToken, {
    ...baseOptions,
    path: "/api/auth",
    maxAge: sevenDays,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie("accessToken", { ...baseOptions, path: "/" });
  res.clearCookie("refreshToken", { ...baseOptions, path: "/api/auth" });
}
