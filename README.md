# TutorTrack

**Attendance, homework and holiday notices for local tuitions — with live alerts for parents and students.**

Local tutors run their classes on paper registers and WhatsApp chats. TutorTrack replaces that: a teacher marks attendance in one tap, posts homework with a worksheet photo, or announces a holiday — and every parent and student gets notified instantly, in the app and by email.

## Why it's interesting

- **Real-time, not polling.** Attendance marks, homework posts and notices push to the right people over Socket.IO the moment they happen.
- **Secure session design.** Short-lived JWT access tokens (15 min) + rotating refresh tokens (7 days) in httpOnly cookies, with a grace window for multi-tab races and Redis-backed rate limiting.
- **Async by default.** All email (invites, homework reminders, notices) goes through a BullMQ queue backed by Redis — a scheduled worker sends homework reminders the day before deadlines.
- **Role-based product, one codebase.** Teachers manage batches/students; parents see only their children; students see their own classes — enforced server-side per tuition ("tenant").

## Features

| For teachers | For parents & students |
|---|---|
| One-tap attendance per class | Instant "present / absent / late" alerts |
| Batches with schedules & student rosters | Homework feed with due dates & files |
| Homework posts with worksheet uploads | Automatic reminder the day before due |
| Holiday / class-cancelled / general notices | Holiday & notice alerts by email + in-app |
| Invite students & parents by email link | Private accounts — no shared passwords |
| Pause/remove students (kills sessions) | Works on any phone browser — no app install |

## How it works

```
Browser (Next.js :3001)
   │  same-origin /api/* calls (cookies stay first-party)
   ▼
Next.js rewrites ──► Express API (:3000)
                        ├── Prisma ──► PostgreSQL (Neon)
                        ├── JWT auth (access + refresh cookies)
                        ├── Socket.IO ──► live updates to the right rooms
                        ├── BullMQ ──► Redis (Upstash)
                        │      └── email worker (Resend / SMTP)
                        └── S3 presigned URLs ──► worksheet & avatar uploads
```

**Auth flow:** signup/login issues an `accessToken` cookie (15-min JWT) and a `refreshToken` cookie scoped to `/api/auth` only (7 days, rotating, stored hashed in Postgres). An axios interceptor silently refreshes on `TOKEN_EXPIRED`; a race window (`REFRESH_GRACE_SECONDS`) keeps two open tabs from logging each other out. Google OAuth is supported for teachers and parents.

**Tenancy:** every teacher owns a `Tuition`; students and batches belong to it; parents are linked to students via `ParentStudent`. All queries are scoped server-side — parents literally cannot request another family's data.

**Realtime:** Socket.IO rooms per user push attendance/homework/notice events; the frontend invalidates React Query caches on receipt.

## Tech stack

**Frontend** — Next.js 15 (App Router), TypeScript, Tailwind CSS, Radix UI, Redux Toolkit, TanStack Query, Socket.IO client, Axios

**Backend** — Node.js, Express 5, TypeScript, Prisma 7 (driver adapter), Zod, Passport (Google OAuth), jsonwebtoken, bcrypt, Helmet, express-rate-limit, BullMQ, Nodemailer/Resend, AWS S3 SDK

**Data & infra** — PostgreSQL (Neon), Redis (Upstash), Docker (multi-stage, non-root), docker-compose, deployable to Render/Fly.io

## Project structure

```
├── backend/          # Express API + Socket.IO + workers
│   ├── src/modules/  # auth, students, batches, attendance,
│   │                 # homework, notices, notifications, uploads, dashboard
│   ├── src/queues/   # BullMQ email worker + templates
│   ├── src/socket/   # Socket.IO server & auth
│   └── prisma/       # schema & migrations
├── frontend/         # Next.js app
│   ├── app/(app)/    # authenticated pages (dashboard, batches,
│   │                 # attendance, homework, notices, students)
│   ├── app/(auth)/   # login, signup, verify-email, set-password
│   ├── middleware.ts # route guard (session cookie check)
│   └── components/   # AppShell, dashboards per role, UI kit
└── docker-compose.yml
```

## Running locally

Requires Node 20+, PostgreSQL and Redis (or the hosted Neon/Upstash URLs).

```bash
# Backend → http://localhost:3000
cd backend
cp .env.example .env        # fill in values (see below)
npm install
npx prisma migrate dev
npm run dev                 # also starts the email worker

# Frontend → http://localhost:3001 (second terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

The only env names that matter are listed in `backend/.env.example`; the single file that reads `process.env` is `backend/src/config/env.ts` (zod-validated at boot — the server refuses to start with a clear message if something's missing).

**External setup (one-time):**
- Google Cloud OAuth redirect URI: `http://localhost:3001/api/auth/google/callback` (goes through the Next.js proxy so cookies land on :3001)
- S3 bucket CORS must allow `PUT` from `http://localhost:3001`; files are served via short-lived signed URLs

## Deployment

Backend ships as a multi-stage Docker image (build stage compiles TS + generates the Prisma client; runtime stage is `node dist/server.js` as non-root with a `/health` check):

```bash
docker build -t tutortrack-backend .
docker run -p 3000:3000 --env-file .env tutortrack-backend
```

Works on Render/Fly.io/Railway as a private registry image or direct-from-Git Docker deploy. Frontend deploys to Vercel/Netlify with `BACKEND_URL` pointed at the API.

## Status

- `next build` clean — all routes typecheck
- Backend compiles clean; auth, email queue and realtime verified locally
- See `EXPLANATION.md` for the detailed flow walkthrough
