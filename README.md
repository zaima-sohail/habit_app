# Habit & Goal Tracker 

Production-grade REST + real-time API for a Daily Habit & Goal Tracker, built for the Khizex Full-Stack Internship assignment.

This README covers the both part  setup, environment variables, architecture, and — most importantly — how streak concurrency, timezone correctness, and real-time sync were handled, since these were called out as core, non-negotiable requirements.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js + TypeScript (strict mode, zero `any`) |
| Framework | Express |
| Database | MongoDB (Mongoose ODM) |
| Real-time | Socket.IO |
| Scheduling | node-cron |
| Email | Nodemailer (Ethereal for dev/testing) |
| Auth | JWT (access + refresh) via httpOnly cookies, bcrypt |
| Validation | Zod |
| Security headers | Helmet |
| Rate limiting | express-rate-limit |
| Testing | Jest + ts-jest |
| Date/timezone math | Luxon |

**Why Express + a separate backend instead of Next.js API routes:** Socket.IO requires a long-lived process to hold open WebSocket connections. Vercel-style serverless functions spin down between invocations, so the real-time admin dashboard (a core requirement) can't live there. Keeping the API, sockets, and cron jobs in one long-running Express process on Render/Railway keeps the whole real-time layer in one predictable place, while the frontend still deploys separately on Vercel.

---

## Setup Instructions

```bash
cd server
npm install
cp .env.example .env   # fill in real values, see below
npm run dev             # starts the API + socket server + cron jobs together
npm test                 # runs the Jest unit test suite
npx tsc --noEmit          # type-checks the whole project
```

The server starts on `http://localhost:5000` by default (configurable via `PORT`).

---

## Environment Variables

Names only — see `.env.example` for the full list with no real values filled in. `.env` is git-ignored and was never committed to the repository.

| Variable | Purpose |
|---|---|
| `PORT` | Port the Express/Socket.IO server listens on |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | Signs short-lived access tokens |
| `JWT_REFRESH_SECRET` | Signs longer-lived refresh tokens (kept separate from the access secret so a leaked access secret alone can't forge refresh tokens) |
| `CLIENT_ORIGIN` | Frontend origin, used for CORS and Socket.IO CORS, and for building reset-password links |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Email delivery credentials (Ethereal in dev; swap for Resend/SendGrid/real SMTP in production) |

All variables are validated at boot with a Zod schema (`src/config/env.ts`). If anything is missing or malformed, the process fails immediately at startup with a clear error — rather than crashing confusingly mid-request later.

---

## Architecture Overview

```
src/
  config/      → env validation, DB connection
  models/      → Mongoose schemas (User, Habit, Goal, HabitLog, Reminder)
  middleware/  → auth, admin-role guard, ownership checks, Zod validation, rate limiting
  controllers/ → thin HTTP layer — parses request, calls a service, shapes the response
  services/    → business logic (check-in, streak calculation, analytics) — no HTTP concerns
  routes/      → wires middleware + controllers together per resource
  sockets/     → Socket.IO setup, JWT-authenticated connections, admin room
  jobs/        → cron jobs for reminder generation + delivery
  utils/       → date/timezone helpers, JWT helpers, mailer, error-narrowing helpers
```

Routes stay thin (auth/validation/ownership only), controllers translate HTTP ↔ domain calls, and all actual logic (streak math, analytics aggregation, check-in rules) lives in `services/`, decoupled from Express entirely. This is what let the streak-calculation logic get unit-tested directly, without spinning up an HTTP server.

---

## Concurrency-Safe Check-In & Streak Handling

This was explicitly flagged as one of the most important requirements, so it's worth explaining in detail.

### The problem
A double-tap on "mark as done," or two open browser tabs both submitting a check-in for the same day, must not create two log entries or double-count a streak.

### The solution: a database-level unique constraint, not application-code coordination
`HabitLog` has a compound unique index:

```ts
habitLogSchema.index({ habitId: 1, logDate: 1 }, { unique: true });
```

The check-in flow always **attempts an insert first** (`HabitLog.create(...)`). If a log for that `(habitId, logDate)` pair already exists, MongoDB itself rejects the second insert with error code `11000` (duplicate key) — atomically, at the database layer. The application catches that specific error and treats it as a no-op: it returns the existing log and the current streak values, without touching the streak again.

This deliberately avoids the classic race condition of "read today's log in app code → decide in app code → write" — under concurrent requests, both requests could read "no log exists yet" before either writes, and both would then create a log and both would increment the streak. By instead **letting the unique index be the arbiter**, only one write can ever succeed for a given day, regardless of how many simultaneous requests arrive.

The same pattern is reused for `Reminder` documents (unique index on `habitId + scheduledFor`), making the reminder-generation cron job idempotent even if it somehow ran twice in the same minute.

### Streak recalculation strategy: incremental on write, not on read
Streaks are stored directly on the `Habit` document (`currentStreak`, `longestStreak`) and updated **at check-in time**, not recomputed from scratch on every dashboard load.

**Why:** the dashboard is read far more often than a habit is checked in (every page load, every device, every refresh) — while a check-in happens at most once or twice a day per habit. Doing the more expensive calculation on the rare write, and keeping reads to a cheap field lookup, is the right trade-off for this access pattern. Full-history recomputation would mean scanning months of logs on every single page view, which doesn't scale.

The one exception is **undo**: since undoing a check-in is rare, the streak is recomputed from the full log history on undo rather than trying to "cleverly" decrement it — correctness matters more than speed on a rare path, and recomputing avoids subtle bugs from trying to reverse-engineer what the streak "should" become.

Non-daily frequencies (`x_per_week`, `interval`) use a different calculation than `daily`:
- **daily** — streak continues only if the new check-in date is exactly one calendar day after the last logged date; any larger gap resets it.
- **x_per_week** — logs are bucketed into Monday–Sunday weeks; the streak counts consecutive weeks where the check-in count met the configured `timesPerWeek` target.
- **interval** (e.g. every 3 days) — the streak continues as long as consecutive check-ins are spaced at or within the configured `intervalDays`; a larger gap resets it.

`longestStreak` is tracked independently and only ever increases — it is never reduced when `currentStreak` resets, so historical bests survive edits, undos, and gaps.

---

## Timezone Correctness

"Today" is never computed from server time or raw UTC arithmetic. Each `HabitLog.logDate` is stored as a plain `"YYYY-MM-DD"` string, computed from **the user's own IANA timezone** (stored on their profile, e.g. `Asia/Karachi`) at the moment of check-in, using Luxon:

```ts
DateTime.fromJSDate(date, { zone: "utc" }).setZone(timezone).toFormat("yyyy-LL-dd")
```

This sidesteps two classic bugs:
- **Midnight boundary bugs** — a user checking in at 11:58 PM their local time and again at 12:02 AM would, under naive UTC-based day logic, sometimes land on the same "day" and sometimes not, depending on the user's UTC offset. Because the day boundary is computed in the user's own zone every time, this is consistent regardless of server location or the user's offset from UTC.
- **DST transition bugs** — subtracting/adding raw milliseconds across a daylight-saving change produces an off-by-one-hour error that can flip which calendar day a timestamp lands on. Luxon's zone-aware date arithmetic (used in `daysBetween`, `subtractDays`) accounts for DST transitions correctly, which is directly covered by a unit test using a real 2026 DST transition date.

---

## Connection Pooling

MongoDB connection pooling is configured explicitly rather than left at driver defaults:

```ts
await mongoose.connect(uri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000,
});
```

**Sizing rationale:** this is a single long-running Express process (not a serverless function spinning up a new connection per invocation), so one pool shared across all incoming requests is correct. `maxPoolSize: 20` was chosen as a starting point comfortably under MongoDB Atlas's free/shared-tier connection limits, leaving headroom for the admin dashboard's concurrent Socket.IO-driven queries and the two cron jobs running every minute, without saturating the pool under moderate concurrent load. `minPoolSize: 2` keeps a couple of warm connections ready rather than paying full connection-setup cost on the first request after idle periods.

The connection module also listens for `disconnected`/`reconnected`/`error` events post-boot, so a mid-run database hiccup is logged and recovered from (via the driver's built-in reconnection) rather than silently leaving the app in a broken state after a successful start.

---

## Real-Time Sync (Socket.IO)

An authenticated Socket.IO layer powers the live admin dashboard:

- **Authentication:** the same JWT access-token cookie used for REST requests is parsed and verified during the Socket.IO handshake (`io.use(...)` middleware), so only logged-in users can open a socket connection at all, and only users with `role: "admin"` are joined into an `admins` room.
- **Live check-in feed:** every successful check-in emits a `habit:checkin` event to the `admins` room, carrying the habit, user, streak, and timestamp — giving admins a live activity feed with no polling or manual refresh.
- **Active-user pulse:** each socket connect/disconnect increments/decrements a live counter and emits `users:pulse` to the admin room, giving a real-time concurrent-user count.
- **Reminder failure alerts:** the reminder-delivery cron job tracks a rolling failure rate across all reminders; if it crosses a configured threshold (10%), it emits `reminder:failure_alert` to the admin room immediately, rather than requiring an admin to notice failures by manually checking a table.

Socket.IO is attached to the same raw `http.Server` instance as Express (via `http.createServer(app)`), rather than using `app.listen()` directly, since Socket.IO needs a handle on the underlying HTTP server to upgrade connections to WebSockets.

---

## Reminders & Idempotency

Reminder delivery is split into two independent cron jobs, both running every minute:

1. **Generator** — scans active habits, and for any habit whose `reminderTimes` matches the current time *in that user's own timezone*, creates a `Reminder` document (`status: "scheduled"`). The unique index on `(habitId, scheduledFor)` means if this job somehow double-fires in the same minute, the second attempt is a harmless no-op rather than a duplicate reminder.
2. **Deliverer** — picks up all `"scheduled"` reminders and attempts email delivery. On success, marks `"sent"`; on failure, marks `"failed"`, increments an attempt counter, records the error, and — if the platform-wide failure rate crosses the alert threshold — emits a live Socket.IO alert to admins.

Splitting generation from delivery means a reminder is still scheduled on time even if the email provider is temporarily down, and gives the admin dashboard a genuine `scheduled → sent/failed` pipeline to monitor and retry from, rather than a single opaque "send email" step.

---

## Security

- Passwords hashed with **bcrypt** (cost factor 12) — never stored in plaintext.
- JWT **access tokens (15 min)** and **refresh tokens (7 days)** use separate secrets, delivered only as **httpOnly, sameSite=lax cookies** (never localStorage, which is readable by any injected script).
- Password-reset tokens are **hashed (SHA-256) before storing** in the database, so a compromised database doesn't expose usable reset tokens, and each token expires after 15 minutes and is single-use (cleared on successful reset).
- `forgotPassword` always returns an identical generic response whether or not the email is registered, to prevent account enumeration.
- Every habit/goal/log/admin route verifies **ownership or role server-side** (`req.user.userId` from the verified JWT — never a client-supplied ID) via dedicated ownership middleware, rather than trusting the frontend to hide a button.
- All input is validated at runtime with **Zod** schemas before it reaches any controller logic; unrecognized fields are stripped automatically, which also mitigates mass-assignment risks.
- All database access goes through **Mongoose** with parameterized queries — no string-concatenated queries anywhere, eliminating NoSQL injection vectors.
- **Helmet** sets standard security headers (`X-Frame-Options`, `X-Content-Type-Options`, HSTS, etc.) on every response.
- **Rate limiting** is applied to login (10 attempts / 15 min), forgot-password (5 / 15 min), and check-in (20 / min) to reduce brute-force and spam abuse.
- No secrets are hardcoded anywhere in source; all live in `.env` (git-ignored), with `.env.example` providing placeholder key names only.

---

## Testing

Unit tests (Jest + ts-jest) cover the date/timezone utility functions that the entire streak-and-reminder system depends on — including a real 2026 DST-transition date and a check that the same UTC instant resolves to different local calendar dates in different timezones. Full coverage wasn't the goal; covering the logic most likely to silently produce wrong data (day-boundary and gap math) was.

```bash
npm test
```# Habit & Goal Tracker — Frontend (Ember)

Next.js (App Router) frontend for the Daily Habit & Goal Tracker assignment. This README covers the **frontend only** — see the `server/README.md` for backend architecture, concurrency, and timezone handling.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 |
| Animation | Framer Motion |
| 3D | Three.js + React Three Fiber + drei |
| Charts | Recharts |
| Tilt/depth effect | react-parallax-tilt |
| Icons | lucide-react |
| Real-time | socket.io-client |
| HTTP | Axios (with cookie-based auth) |
| Fonts | Fraunces (display), Inter (body), IBM Plex Mono (data/streak numbers) |

---

## Setup Instructions

```bash
cd habit-web
npm install
cp .env.local.example .env.local   # fill in the API URL
npm run dev
```

The app starts on `http://localhost:3000` by default and expects the backend (`server/`) running on `http://localhost:5000`.

## Environment Variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the backend API (e.g. `http://localhost:5000` in dev, the deployed backend URL in production) |

Only variables prefixed `NEXT_PUBLIC_` are exposed to browser code in Next.js, which is why the API URL uses that prefix — no secrets live on the frontend, since all sensitive operations (JWT signing, password hashing, DB access) happen server-side.

---

## Architecture Overview

```
app/
  page.tsx                → landing page (3D hero)
  login/, register/       → auth pages
  forgot-password/, reset-password/
  dashboard/               → main habit list + check-in
  habits/[id]/             → habit detail: 3D streak flame, heatmap, charts
  goals/, goals/[id]/      → goal CRUD + progress ring
  notifications/           → pending/recent reminders
  profile/                 → account settings
  admin/
    layout.tsx              → role-gate for all /admin/* routes
    users/, reminders/, live/ → admin panel + live Socket.IO dashboard
  not-found.tsx             → custom 404
components/
  StreakFlame3D.tsx         → 3D streak visualization (habit detail page)
  HeroScene.tsx             → 3D landing page hero (orbiting core + particles)
  Heatmap.tsx               → GitHub-style contribution heatmap
  CategoryIcon.tsx          → category-colored icon badges
lib/
  api.ts                    → shared Axios instance (httpOnly cookie auth)
  socket.ts                 → shared Socket.IO client instance
```

Pages are kept as thin as reasonably possible: data-fetching and mutation calls go through the shared `lib/api.ts` Axios instance, which automatically sends the httpOnly `accessToken`/`refreshToken` cookies set by the backend (`withCredentials: true`) — the frontend never touches raw tokens directly.

---

## Authentication Model

The frontend holds **no tokens in JavaScript-accessible storage** — no localStorage, no sessionStorage, no cookies read by client code. Login/register/refresh/logout all set and clear httpOnly cookies server-side; the frontend simply calls the endpoint and reacts to the HTTP status code. This was a deliberate security choice matching the backend's design: even if a script injection occurred on the frontend, there would be no token sitting in an inspectable JS variable to steal.

Protected pages (`dashboard`, `habits/[id]`, `goals`, etc.) each fetch their own data on mount and redirect to `/login` on a `401`, rather than relying on a global auth-guard wrapper — simple and explicit given the size of the app.

---

## 3D Components (Required, Section 4.5)

Three genuine Three.js/React Three Fiber scenes are used, each serving a distinct purpose rather than being decorative filler:

1. **`HeroScene.tsx`** (landing page) — a distorted, glowing "ember" core with two independently tilted, rotating orbit rings and a particle field, rendered inside `@react-three/fiber`'s `<Canvas>`. Sets the brand's visual identity on first impression.
2. **`StreakFlame3D.tsx`** (habit detail page) — a `MeshDistortMaterial` sphere whose scale, color, and glow intensity scale directly with `currentStreak`, so a longer streak visibly looks "hotter." This is the literal "streak flame" the assignment suggests.
3. **Tilt-on-hover depth** (dashboard) — `react-parallax-tilt` wraps each habit card, giving a subtle 3D tilt + glare response to mouse movement, satisfying the "subtle 3D depth on habit/goal cards" suggestion without a second WebGL canvas per card (an earlier per-card 3D badge attempt was reverted after hitting the browser's simultaneous-WebGL-context limit with many habits — documented as a trade-off below).

All 3D `Canvas` components are loaded via `next/dynamic` with `{ ssr: false }`, since WebGL has no server-side rendering context — attempting to server-render a `<Canvas>` throws at build time.

---

## Real-Time (Socket.IO)

`lib/socket.ts` exports a single shared, lazily-created Socket.IO client (`autoConnect: false`), so multiple pages can call `.connect()`/`.disconnect()` without creating duplicate connections. The admin **Live Activity** page (`admin/live/page.tsx`) is the primary consumer:

- `users:pulse` → live active-connection count
- `habit:checkin` → live activity feed of check-ins across all users, appended without a page refresh
- `reminder:failure_alert` → red banner pushed the instant the backend's failure-rate threshold is crossed

The dashboard page also opens a socket connection on mount (even for non-admin users) purely so the active-user count reflects real concurrent usage, not just admins with the live page open.

---

## Data Visualization

- **Heatmap** (`components/Heatmap.tsx`) — a pure CSS-grid GitHub-style contribution graph over the last 12 weeks, built from the backend's `/history` endpoint, with no charting library dependency for something this simple.
- **Completion charts** (`recharts`) — weekly/monthly completion-rate bars on the habit detail page, sourced from the backend's `/stats?period=week|month` endpoint (which itself accounts for each habit's frequency type — daily vs. x-per-week vs. interval — server-side, so the frontend just renders whatever percentage comes back).
- **Goal progress ring** — a hand-drawn SVG ring (stroke-dasharray animation) rather than a charting library, since it's a single value and a library would be overkill.

---

## Motion & Accessibility

Framer Motion drives page-entry animations (hero text, feature cards) with `whileInView` reveals on the landing page. `prefers-reduced-motion` handling is a known gap — see Trade-offs below.

---

## Known Trade-offs / What I'd Improve With More Time

- **`prefers-reduced-motion` is not yet wired into the Framer Motion variants.** Motion works well but doesn't currently check the media query to reduce/disable animation for users who've requested it at the OS level — a straightforward follow-up using `useReducedMotion()` from Framer Motion.
- **Habit creation only supports `daily` frequency from the UI.** The backend fully supports `x_per_week` and `interval` frequencies (and their streak math is unit-tested), but the dashboard's create-habit form doesn't yet expose a frequency-type selector — those types can currently only be created via the API directly. This is the next piece I'd build.
- **Backfill (logging a past date) has no dedicated UI.** The backend's check-in endpoint accepts an optional `date` field for exactly this purpose, but the dashboard's "Mark done" button only ever sends today's date. A small date-picker modal on each habit card would close this gap.
- **An earlier attempt at a 3D icon per habit card was reverted** after discovering it silently broke past ~8 simultaneous habits due to the browser's WebGL context limit — replaced with a single shared `CategoryIcon` (SVG, not 3D) per card plus the parallax-tilt depth effect, keeping the "3D depth on cards" spirit of the spec without the reliability issue.
- **Token refresh is reactive, not proactive** — an Axios response interceptor retries a request once after a `401` by calling `/api/auth/refresh`, rather than refreshing on a timer before expiry. Works correctly but means the very first request after a 15-minute idle period pays one extra round-trip.

