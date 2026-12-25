import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env";

// Prisma 7 talks to the database through a "driver adapter".
// The adapter wraps the normal `pg` driver, and holds the connection pool.
const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  // Prisma 6 gave up after 5 seconds when the database was unreachable. The pg driver waits forever
  // by default, so we set the same limit ourselves.
  connectionTimeoutMillis: 5000,
});

export const prisma = new PrismaClient({ adapter });
