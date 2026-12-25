# TutorTrack: the complete explanation

## 1. The story

Think of a small tuition in your neighbourhood. Sharma Sir teaches Class 10 Maths at 5 PM, three days a week. Twenty students come. Today, three of them did not. Their parents have no idea, because the only "system" is Sir's notebook. Tomorrow is a holiday, but half the students will find out by standing outside a locked door.

TutorTrack replaces that notebook with something that talks back:

- **Sir marks attendance** in one screen. Each parent gets a live alert (and an email if the child is absent or late).
- **Sir posts homework** with a photo of the worksheet. Students get it instantly and a reminder the evening before it is due.
- **Sir sends a holiday notice** once. Everyone is told.
- **Nobody can sneak in.** A student can log in only if Sir admitted them. If Sir pauses a student, that student is logged out that very second.

There are three kinds of users:

| Role | How they get an account | What they can do |
|---|---|---|
| Teacher | Signs up (email or Google) | Everything: batches, students, attendance, homework, notices |
| Student | Teacher admits them, they set a password from an email link | See own batches, homework, notices, attendance |
| Parent | Created automatically when the teacher enters the parent email | See own child's attendance, homework, notices; get live alerts |

## 2. The big picture

```
Browser (localhost:3001)
   |
   |  every /api/... request
   v
Next.js  ---- proxy (rewrites) ---->  Express backend (localhost:3000)
                                          |        |         |
                                          |        |         +--> Redis: cache, locks, rate limit, BullMQ queue
                                          |        +----------> PostgreSQL (through Prisma)
                                          |
                                          +--> BullMQ worker --> Nodemailer --> emails
                                          +--> Socket.io ------------------> live notifications (browser connects directly)
                                          +--> S3: only creates one-time upload/view links

Browser --PUT file--> S3   (the file never touches our server)
```

An analogy for the whole system: it is a **school office**.

- Express is the **front desk**. It checks your ID card (cookie) and sends you to the right room.
- Postgres is the **record room**: the permanent files.
- Redis is the **sticky notes on the desk**: fast, short-lived. "Someone is already sending this notice." "This person asked 5 times in a minute."
- BullMQ is the **mail clerk with a to-do tray**. The front desk drops a letter in the tray and carries on. The clerk sends it, and tries again if the post office is closed.
- Socket.io is the **bell on the classroom door**: it rings the moment something happens.
- S3 is the **storage cupboard** outside the office. We hand the student a one-time key, and they put their own file in the cupboard.

## 3. Folder map

```
backend/
  prisma/schema.prisma        all database tables
  src/
    server.ts                 starts HTTP, Socket.io and the email worker
    app.ts                    middleware + all routes
    config/                   env, prisma, redis, s3, mailer, constants
    middleware/               auth, validate (Zod), rateLimit, errorHandler
    lib/redisTools.ts         lock + cache helpers (tiny, easy to read)
    queues/                   email queue, worker, templates, homework reminder
    socket/socket.ts          Socket.io setup
    services/                 notification, recipients, access checks
    utils/                    tokens, cookies, dates, AppError
    modules/                  one folder per feature:
      auth/  students/  batches/  attendance/  homework/  notices/
      notifications/  uploads/  dashboard/
      each has:  *.routes.ts  (URLs)  ->  *.controller.ts (logic)  +  *.schema.ts (Zod rules)

frontend/
  next.config.mjs             the proxy
  app/(auth)/                 login, signup, verify-email, set-password, forgot-password
  app/(app)/                  logged-in pages (dashboard, students, batches, attendance, homework, notices)
  components/ui/              shadcn-style building blocks (button, dialog, input...)
  components/                 layout, dashboard, students, attendance pieces
  lib/api.ts                  axios + automatic token refresh
  store/                      Redux Toolkit (logged-in user, notifications)
  hooks/                      useSocket, shared TanStack Query hooks
```

The rule in every module: **routes** list the URLs, **schema** says what a valid request looks like, **controller** does the work. If you can read one module, you can read all nine.

## 4. Tokens and cookies (the heart of login)

### Why two tokens?

Imagine a cinema.

- The **access token** is your **ticket for tonight's show**. It is checked at every door, so it must be cheap to check, and it expires fast (15 minutes). If someone steals it, they can only use it for a few minutes.
- The **refresh token** is your **membership card**. It lives 7 days. It is not shown at every door. It is shown only at the counter when your ticket has expired, to get a new ticket.

Both live in **httpOnly cookies**. "httpOnly" means JavaScript on the page cannot read them, so a script injected into the page (XSS) cannot steal them. The browser attaches them to requests by itself.

| | Access token | Refresh token |
|---|---|---|
| What it is | JWT (signed text with the user id) | 64 random hex characters |
| Lives | 15 minutes | 7 days |
| Cookie path | `/` (sent everywhere) | `/api/auth` (sent only to auth routes) |
| In the database? | No | Yes, **only its SHA-256 hash** |

### Why do we store only the hash of the refresh token?

If someone steals a copy of the database, a list of hashes is useless to them. They cannot turn a hash back into the token. It is like a shop keeping only a **fingerprint** of your key, never the key itself. The same idea is used for email-link tokens (`VerificationToken.tokenHash`).

### Why does the access cookie live 7 days if the token inside dies in 15 minutes?

Look at `utils/cookies.ts`. If the cookie itself lasted 15 minutes, the browser would delete it, and the server could not tell "your ticket expired, go refresh" from "you never logged in". With a long-lived cookie holding a short-lived JWT, an expired JWT gives the code `TOKEN_EXPIRED`, which tells the frontend: *refresh, then retry*.

### The whole login timeline

1. `POST /api/auth/login` checks the password with bcrypt, then `startSession()` makes both tokens, saves the refresh hash, and sets both cookies.
2. The frontend calls APIs. The cookies go along automatically.
3. After 15 minutes the access token is dead. The backend answers `401 TOKEN_EXPIRED`.
4. The axios interceptor (`frontend/lib/api.ts`) calls `POST /api/auth/refresh`, then **repeats the original request**. The user notices nothing.
5. After 7 days of not refreshing, the refresh token dies too. The user goes to the login page.

## 5. Refresh token rotation (line by line)

This is the best interview talking point, so here it is slowly. The code is `refresh()` in `auth.controller.ts`.

**Rotation** means: every time you use the membership card at the counter, they **take it away and give you a new one**. An old card never works again.

```ts
const rawToken = req.cookies.refreshToken;
if (!rawToken) throw new AppError(401, "Please log in", "NOT_LOGGED_IN");
```
Read the cookie. No cookie means no session.

```ts
const saved = await prisma.refreshToken.findUnique({
  where: { tokenHash: hashToken(rawToken) },
  include: { user: true },
});
```
We never saved the raw token. So we hash what the browser sent and look for that hash.

```ts
if (saved.revokedAt) { ... }
```
`revokedAt` is filled when a token has already been used (or the user logged out). So this is a **used card coming back**. Two possible reasons:

```ts
if (secondsAgo < REFRESH_GRACE_SECONDS) {
  throw new AppError(401, "Session was just refreshed. Try again.", "REFRESH_RACE");
}
```
1. **Two browser tabs refreshed at the same moment.** Tab A got the new card. Tab B arrived a split second later with the old one. This is harmless, so within 10 seconds we just say "try again" (the frontend retries, and by then the cookie is already new).

```ts
await revokeAllRefreshTokens(saved.userId);
clearAuthCookies(res);
throw new AppError(401, "Your session was not safe. Please log in again.", "TOKEN_REUSED");
```
2. **Someone used an old card much later.** The real owner already moved on to a newer card, so this old copy was probably stolen. We cancel **every** card of this user. Thief and owner are both logged out, and the owner simply logs in again. This is called **reuse detection**.

```ts
await prisma.refreshToken.update({
  where: { id: saved.id },
  data: { revokedAt: new Date(), lastUsedAt: new Date() },
});
await startSession(res, saved.userId);
```
The normal path: mark the old token used (`revokedAt`, `lastUsedAt`), then `startSession` creates a **new** access token and a **new** refresh token and sets both cookies.

**Why the frontend refreshes only once** (`lib/api.ts`): if the dashboard fires 5 requests and all get `TOKEN_EXPIRED`, we do not want 5 refresh calls. A single shared `refreshPromise` makes all five wait for the same refresh.

## 6. "No admission, no login" and the parent rule

### Students

A student **cannot sign up**. There is no student signup route at all. The only way to get a student account is `POST /api/students` by a teacher:

1. The teacher enters name, student email, parent name, parent email, batches.
2. We create the student with `status: INVITED` and **no password**. A user without a password cannot pass `login()` (`if (!user.passwordHash) -> 401`).
3. A `SET_PASSWORD` token is created and an invite email is queued.
4. The student clicks the link, picks a password, and becomes `ACTIVE`.

The teacher never sees or chooses the student's password. (Passwords shared over WhatsApp are how accounts get misused.)

**Pausing a student** (`updateStudentStatus`): sets `INACTIVE` **and** revokes all refresh tokens. Also, `requireAuth` checks the user's status in the database on **every request**, so the 15-minute access token cannot be used after a pause. The effect is instant, like cancelling a gate pass: it does not wait for the pass to expire.

### Parents

The question was: *the teacher added `rahul@gmail.com`, but the parent logs in with `rahul.work@gmail.com`. That must not work.*

The rule: **the teacher decides which email is allowed; the parent never chooses.**

- When the teacher adds a student, we also create a **parent user** with that exact email and status `INVITED`, plus a row in `ParentStudent` linking parent and child. (Compared with the first sketch of the design, the parent user is created at invite time, because the token table needs a real user id.)
- **Email and password path:** the invite link is sent only to that email. Clicking it proves the person owns that inbox.
- **Google path** (`google.ts`): after Google confirms who the person is, we look the email up. For the parent button, `if (!user || user.role !== "PARENT")` -> redirect back with `parent_not_registered`. We **never** create an account from Google on the parent path. So `rahul.work@gmail.com` is rejected with a clear message.
- **Parent wants a new email?** They call the teacher. `changeParent` deletes the old link, creates the new parent, and sends a new invite. An old parent with no children left is set `INACTIVE` and logged out.
- **One parent, two children:** if the teacher types the same parent email for two students, we reuse the **same** parent user and add a second `ParentStudent` row.

The login page asks "Teacher / Student / Parent" so the Google button knows which route to use (`/api/auth/google/parent` or `/google/teacher`). The choice is remembered in a short-lived cookie (`googleRole`) while the person is away at Google.

## 7. Google login without sessions

Passport normally stores the user in a **session** (server memory). We do not want that, because we already have our own cookies.

So we use Passport for **one job only**: talk to Google and give us the profile. Look at `google.ts`:

- `passport.use(new GoogleStrategy(...))` describes our Google app. The function we pass receives Google's profile and just hands back `{ googleId, email, name, emailVerified }`.
- `passport.authenticate("google", { session: false })` means *do not make a session*.
- In `googleCallback` we run our own rules (parent or teacher, inactive or not) and call `startSession()`, the same function the password login uses. From there on, Google is forgotten and our cookies do everything.

Think of Passport as a **security guard at the gate who only checks your Google ID**. After that, you get a normal TutorTrack ID card.

Why the callback URL points to port **3001**: Google sends the browser back to `localhost:3001/api/auth/google/callback`, the Next.js proxy forwards it to the backend, and the backend sets the cookies on that response. The cookies are therefore set for the origin the user actually uses.

## 8. Multi-tenancy: many teachers, one database

Many teachers use the same tables. Teacher A must **never** see Teacher B's students. It is like many shops in one market: one building, separate shutters.

How we do it, in the simplest way possible: **every query has `tuitionId` in its `where`.** Look at any teacher controller:

```ts
const tuitionId = req.authUser!.tuitionId!;
const batch = await prisma.batch.findFirst({ where: { id: batchId, tuitionId } });
if (!batch) throw new AppError(404, "Batch not found");
```

`tuitionId` comes from the logged-in user (from the database, never from the request body). So if Teacher B guesses Teacher A's batch id, the query finds **nothing** and answers "not found". Same pattern for students, attendance, homework, notices.

Other places that protect the same wall:

- `createStudent` checks that every `batchId` belongs to this tuition.
- `presignUpload` puts `tuitionId/` at the start of every S3 key, and `createHomework`/`createStudent` refuse a key that does not start with the caller's `tuitionId/`.
- `canViewStudent` (`access.service.ts`) decides who may see one student's data: the teacher of that tuition, the student themself, or a linked parent.

**Test to do in your interview demo:** log in as two different teachers, copy a student id from one, call `GET /api/attendance/student/<id>?month=2026-12` as the other. It returns "Student not found".

## 9. Attendance, the lock, and live alerts

`saveAttendance` in `attendance.controller.ts` is the busiest function. Here is what it does, in order:

1. **Checks the batch is yours** (tuition wall).
2. **Takes a lock** in Redis: `lock:attendance:<batchId>:<date>` for 10 seconds.
3. Loads the students of the batch and any attendance already saved for that day.
4. For each mark: `upsert` (create or update) the row. The table has `@@unique([batchId, studentId, date])`, so one student can never have two rows for the same class on the same day.
5. **Only if the status changed**, notifies the parents. Saving the same screen twice does not spam them.
6. Releases the lock in `finally`, even if something crashed.

### How the lock works (line by line)

```ts
const result = await redis.set(key, "1", "EX", seconds, "NX");
return result === "OK";
```

- `SET key value` stores a value.
- `NX` means *only if the key does not exist yet*.
- `EX 10` means *delete it automatically after 10 seconds*.

Redis does this as **one atomic step**. If two requests arrive in the same millisecond, exactly one gets `"OK"` (lock taken) and the other gets `null`. The loser gets a polite "please wait" message.

An analogy: a **lift button**. Pressing it 10 times does not call 10 lifts. The first press is accepted; the rest are ignored until the lift is done. And if the lift breaks, the `EX` timer makes sure the button is not stuck forever.

The same helper is used for: resending the verification email, forgot password, resending a student invite, and sending a notice (so a double-click on "Send" does not email 40 parents twice).

### What the parent receives

For every parent of that student, `notifyUser()` does two things (`services/notification.service.ts`):

1. Saves a row in `Notification` (so the bell icon shows it later).
2. Emits a Socket.io event to the room `user:<parentId>`, so a parent with the app open sees a toast **instantly**.

For `ABSENT` and `LATE`, an email is also queued (`ATTENDANCE_ALERT`). We do not email for `PRESENT`, to avoid flooding inboxes. The bell and toast still show "Aarav was marked present".

## 10. The email queue (BullMQ + Nodemailer)

**Problem:** sending an email takes 1 to 3 seconds and can fail. If the API waited for it, signup would be slow, and a mail server hiccup would break signup.

**Solution:** the API only **drops a job in a tray** (the Redis queue) and answers immediately. A separate **worker** picks jobs up and sends them.

```ts
await queueEmail({ type: "VERIFY_EMAIL", to, name, link });
```
That one line takes milliseconds.

Where the pieces live:

| File | Job |
|---|---|
| `email.types.ts` | The list of all email kinds and what data each needs |
| `email.queue.ts` | The tray. `queueEmail`, `queueManyEmails`. Retries: 3 attempts, waiting 5s, 10s, 20s (exponential backoff) |
| `email.worker.ts` | Takes a job, builds the email, sends it with Nodemailer |
| `email.templates.ts` | The HTML for every email. User text is escaped first, so nobody can inject HTML |
| `homeworkReminder.ts` | The delayed job (next section) |

`server.ts` starts the worker in the **same process** to keep things simple. In a bigger system you would run it as a separate process so that heavy email traffic never slows the API.

### The delayed job: homework reminder

When the teacher posts homework due on the 25th, `scheduleHomeworkReminder` plans **one** job for the 24th at 12:00 UTC (about 5:30 PM in India):

```ts
const reminderTime = dueDate.getTime() - 24*60*60*1000 + REMINDER_HOUR_UTC*60*60*1000;
const delay = reminderTime - Date.now();
await queueEmail({ type: "HOMEWORK_REMINDER", homeworkId }, { delay, jobId: ... });
```

Slowly: `dueDate` is midnight at the start of the 25th. Minus one day gives the start of the 24th. Plus 12 hours gives the 24th at noon UTC. The `delay` is how many milliseconds to wait from now. BullMQ keeps the job asleep in Redis until then.

When it wakes up, `runHomeworkReminder` **looks up the homework again**. If the teacher deleted it in the meantime, it quietly stops. Deleting homework also removes the planned job (`cancelHomeworkReminder`), using the fixed `jobId` we gave it. If the homework was posted too late for a reminder (`delay <= 0`), we skip it.

## 11. Caching and rate limiting

### Cache: the notice list

Every student and parent opens the notices page often, and notices change rarely. So `getNoticesOfTuition` does:

1. Look in Redis (`notices:<tuitionId>`). Found? Return it.
2. Not found? Ask Postgres, store the answer in Redis for 5 minutes, return it.

The part interviewers like is **invalidation**: when a notice is created or deleted, we `deleteCache(...)` straight away, so nobody sees a stale list. Storing is easy; knowing when to throw away is the real skill.

### Rate limiting

`middleware/rateLimit.ts` is 10 lines:

```ts
const count = await redis.incr(key);          // +1, and tell me the new number
if (count === 1) await redis.expire(key, windowSeconds); // first hit starts the clock
if (count > maxRequests) throw new AppError(429, "Too many requests...");
```

`rateLimit("login", 10, 60)` means: at most 10 login attempts per minute per IP. Used on login, signup, resend, forgot password, add student, and presign. `app.set("trust proxy", 1)` is needed so that `req.ip` is the real visitor and not the Next.js proxy.

**Lock vs rate limit** (good question to be ready for): a rate limit says *"you may do this N times per window"* (protects against abuse). A lock says *"only one of these can run right now"* (protects against doing the same job twice). We use both on the resend routes.

## 12. Uploading images to S3 without Multer

**Why not Multer?** With Multer, every file travels through our server: browser -> server -> S3. That uses our memory and bandwidth. Instead, we give the browser a **one-time permission slip** and the browser sends the file straight to S3.

In three steps (`frontend/lib/upload.ts` + `uploads.controller.ts`):

1. **Ask.** Browser: `POST /api/uploads/presign` with the file name and type. The backend checks the user is a teacher, the type is allowed (jpeg, png, webp, pdf), builds a key like `<tuitionId>/homework/<uuid>-worksheet.pdf`, and returns `{ uploadUrl, key }`. The URL is **signed** and works for 5 minutes, for that one key.
2. **Upload.** Browser: `fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file })`. The content type must match what we signed, or S3 refuses.
3. **Save.** Browser sends the `key` along with the form (`POST /api/homework { ..., fileKey }`). We store **only the key** in Postgres.

**Viewing:** the bucket stays private. When we list homework or students, the backend turns each key into a signed **view** link (`keyToUrl`, valid 1 hour). The browser just uses it as an `<a href>` or `<img src>`.

Why save the key and not the URL? A URL expires, and it contains secret signature parts. The key is permanent, and we create a fresh link whenever we need one.

## 13. Live notifications with Socket.io

Look at `socket/socket.ts`:

1. When a browser connects, `io.use(...)` reads the `accessToken` cookie from the handshake and verifies it. No valid cookie, no connection.
2. `socket.join("user:<id>")` puts the connection into a **private room named after the user**.
3. Anywhere in the backend, `getIO().to("user:<id>").emit("notification", data)` reaches exactly that user (on every open tab).

On the frontend, `hooks/useSocket.ts` listens for `notification`, then:

- adds it to Redux (so the bell badge number goes up),
- shows a toast,
- tells TanStack Query to refetch the data that notification is about (`invalidateQueries`), so the attendance card on a parent's dashboard changes **by itself**.

**Why the socket does not use the Next.js proxy:** rewrites are built for plain HTTP requests, and WebSocket upgrades through them are not reliable. So the socket connects directly to port 3000. This still works because browser cookies are **not port-specific**: the `accessToken` cookie set for `localhost` is also sent to `localhost:3000`. (In production, put both under one domain, for example `app.example.com` and `api.example.com`, and set the cookie domain to `.example.com`.)

## 14. The frontend, simply

**The proxy** (`next.config.mjs`): the browser only ever talks to `localhost:3001`. Anything starting with `/api` is quietly forwarded to port 3000. Result: cookies are same-origin, no CORS problems, and `axios` can use `baseURL: "/api"`.

**Who owns which data:**

| Tool | Owns | Why |
|---|---|---|
| **TanStack Query** | Data from the server: students, batches, homework, notices, attendance | It caches, refetches, shows loading states, and `invalidateQueries` refreshes after a change |
| **Redux Toolkit** | The logged-in user and the live notification list | These are app-wide and are also changed by the socket, not just by API calls |

An easy way to remember: if it **lives on the server**, TanStack Query. If it is **the app's own state**, Redux.

**Protecting pages:** `app/(app)/layout.tsx` calls `/auth/me`. No valid session -> go to `/login`. While waiting, a spinner. Every page inside `(app)` gets this for free. The sidebar (`AppShell.tsx`) shows different links per role, and `dashboard/page.tsx` shows a different home page per role.

**Forms:** plain `useState` and `useMutation`, no form library. Each form is: state -> `onSubmit` -> `mutate()` -> toast + `invalidateQueries` + close the dialog.

**Look:** a calm teal and white palette, serif headings (like a printed exercise book), system fonts (no downloads), a yellow marker highlight used only for the active menu item and "today" in the calendar. Photos on the landing and login pages come from Unsplash; if one fails to load, a plain colour shows instead.

## 15. Database tables

| Table | Purpose |
|---|---|
| `Tuition` | One teacher's institute. The "tenant". |
| `User` | Teacher, student or parent (`role`), with `status` INVITED / ACTIVE / INACTIVE |
| `ParentStudent` | Which parent follows which student (many to many) |
| `Batch`, `BatchStudent` | A class group and who is in it |
| `Attendance` | One row per student, batch and day. Unique on those three. |
| `Homework`, `Notice` | What the teacher posts |
| `Notification` | What shows in the bell |
| `RefreshToken` | Hashed refresh tokens, with `revokedAt` and `lastUsedAt` for rotation |
| `VerificationToken` | Hashed email-link tokens. `purpose` = EMAIL_VERIFY, SET_PASSWORD, PARENT_INVITE, PASSWORD_RESET. `expiresAt` is required: a token that never expires is a security hole. |

## 16. Test it yourself (and demo it)

1. **Signup and verify:** sign up as a teacher, open the email link, log in.
2. **Resend lock:** on the "check your inbox" page click resend twice quickly. The second is refused for 60 seconds.
3. **Admit a student:** Students -> Add student. Two emails are sent (student, parent). Before the student sets a password, try to log in as them: "Wrong email or password".
4. **Parent Google rule:** log in as Parent with a Google account whose email is **not** the one you entered. You get "not registered with your child's tuition".
5. **Attendance:** mark a student absent. The parent (second browser) sees a toast instantly and gets an email.
6. **Double-click save:** click "Save attendance" fast twice. Only one run is accepted.
7. **Pause a student** while they are logged in on another browser. Their next click sends them to login.
8. **Token rotation:** set `ACCESS_TOKEN_MINUTES = 1` in `backend/src/config/constants.ts`, log in, wait a minute and click around. The page keeps working because of the silent refresh (watch the `/api/auth/refresh` call in the Network tab). Then copy the `refreshToken` cookie value before a refresh, let a refresh happen, wait 10 seconds and replay the old value with a tool like Postman: every session is cancelled (`TOKEN_REUSED`).
9. **Tenant wall:** with two teachers, try to open the other's student id. "Not found".
10. **Holiday notice:** send one, double-click send. One notice, one batch of emails.
11. **Homework:** post with a photo. Check S3 for the key. Delete it and see that the reminder job is gone from the queue.

## 17. Interview talking points

1. **Hashed tokens in the database.** "If my DB leaks, the tokens are useless."
2. **Refresh rotation with reuse detection**, and the 10-second grace for two tabs. Few beginners think of the race.
3. **Queue instead of inline email.** "Signup takes milliseconds, and failed emails retry on their own."
4. **Lock vs rate limit**, and the lift-button analogy.
5. **Presigned uploads.** "My server never touches image bytes."
6. **Cache invalidation**, not just caching.
7. **Multi-tenancy by `tuitionId` in every query**, proven by a guessing test.
8. **Instant revocation.** Pausing a student logs them out immediately, because status is checked on every request.
9. **"I built it for a real problem I saw"**, which is stronger than any tutorial app.

## 18. What is not in version 1 (your "future scope" slide)

- Fee tracker with automatic reminder emails.
- Weekly report email: attendance percentage and homework done.
- Homework submission (student uploads a photo of the notebook page).
- Test marks and a progress chart.
- A repeating job that tells the teacher "class started 15 minutes ago and attendance is not marked".
- Students without their own email (login by a teacher-given ID).
- Cleanup job for expired refresh and email tokens.
- Running the email worker as its own process, and tests.

Known simplifications to be honest about: the status check on every request is one extra database read per call (cache it in Redis for 30 seconds if traffic grows); the rate limiter's key could survive a crash between two Redis commands (use a Lua script or `EXPIRE ... NX` on Redis 7); and the S3 presigned PUT cannot limit the file size, so a production version would use a presigned POST with a size condition.
