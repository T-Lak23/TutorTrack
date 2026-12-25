// frontend/middleware.ts
import { NextRequest, NextResponse } from "next/server";

// Pages anyone can visit without logging in.
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/set-password",
];

// Pages that bounce to /dashboard when a session cookie already exists.
// Token-link pages (verify-email, set-password, forgot-password) are excluded on
// purpose: a logged-in teacher might open a student's invite link.
const AUTH_PAGES = ["/login", "/signup"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has("accessToken");
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (!isPublic && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (AUTH_PAGES.includes(pathname) && hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Run on page navigations only — never on /api, Next internals, or static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
