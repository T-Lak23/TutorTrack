# ---------- Stage 1: Build ----------
# We compile TypeScript and generate the Prisma client here.
# This stage is thrown away — only its output is copied to the final image.
FROM node:22-alpine AS build

WORKDIR /app

# Install ALL dependencies first (including devDeps like typescript & prisma CLI).
# Copying package files before source code lets Docker cache this layer —
# it only re-runs when dependencies change, not on every code edit.
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the source.
# src/generated is gitignored — `npm run build` triggers `prebuild` → `prisma generate`,
# which recreates it inside the container.
COPY tsconfig.json ./
COPY prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src

# prisma generate needs the var to resolve, but never connects — dummy is fine.
ENV DATABASE_URL_UNPOOLED="postgresql://user:pass@localhost:5432/db"
RUN npm run build
# Result: /app/dist contains compiled JS, including the compiled Prisma client.

# ---------- Stage 2: Runtime ----------
# Small image with ONLY production dependencies and the compiled code.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# Production deps only — no typescript, tsx, prisma CLI, etc.
# This keeps the image small (~150-250MB instead of ~1GB).
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy the compiled output from the build stage.
COPY --from=build /app/dist ./dist

# Run as a non-root user — a security best practice.
# If the container is compromised, the attacker doesn't get root.
RUN addgroup -S app && adduser -S app -G app
USER app

EXPOSE 3000

# Render/K8s/Docker can ping this to know the app is alive.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "dist/server.js"]