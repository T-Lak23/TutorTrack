import { Role, UserStatus } from "../generated/prisma/client";

// The logged-in user. requireAuth fills this in for every protected route.
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  tuitionId: string | null;
  tuitionName: string | null;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}
