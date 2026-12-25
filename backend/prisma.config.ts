import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7: this file tells the Prisma CLI (migrate, generate, studio) where everything is.
// Our app code does NOT read this file. It connects through a driver adapter (see src/config/prisma.ts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL_UNPOOLED"),
  },
});
