import { Request, Response, NextFunction } from "express";
import { Role } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { verifyAccessToken } from "../utils/tokens";

// Runs before every protected route. Checks who the user is.
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = req.cookies.accessToken;
  if (!token) {
    throw new AppError(401, "Please log in", "NOT_LOGGED_IN");
  }

  let userId: string;
  try {
    userId = verifyAccessToken(token).userId;
  } catch {
    // Token is old. The frontend will call /auth/refresh and try again.
    throw new AppError(401, "Access token expired", "TOKEN_EXPIRED");
  }

  // We check the database on every request.
  // This is why pausing a student blocks them immediately, not after 15 minutes.
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tuition: true },
  });

  if (!user) {
    throw new AppError(401, "Please log in", "NOT_LOGGED_IN");
  }
  if (user.status === "INACTIVE") {
    throw new AppError(
      403,
      "Your account is inactive. Please contact your tuition teacher.",
      "ACCOUNT_INACTIVE",
    );
  }

  req.authUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    tuitionId: user.tuitionId,
    tuitionName: user.tuition?.name ?? null,
  };

  next();
}

// Example: requireRole("TEACHER") lets only teachers in.
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      throw new AppError(403, "You are not allowed to do this");
    }
    next();
  };
}
