# CodeArena

An online judge for data structures and algorithms. Users solve problems in a Monaco editor (C++, Java, JavaScript), submissions are compiled and run against hidden test cases inside locked-down Docker containers, and results feed a dashboard, leaderboard and timed contests. Admins manage problems, test cases, users, contests and the judge queue.

**Stack:** React + Vite + Tailwind + Monaco + Recharts · Node + Express · PostgreSQL + Prisma · Redis + BullMQ · Docker

## How judging works

1. `POST /api/submissions` stores the submission as `PENDING` and enqueues a BullMQ job.
2. A worker (`backend/src/judge/queue.js`) picks the job up, starts a sandbox container, writes the code into it, compiles it (C++ and Java), then runs every test case with the input on stdin.
3. Output is compared with the expected output after trimming trailing whitespace per line. The first failing case stops the run and sets the verdict (`WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `RUNTIME_ERROR`, `COMPILATION_ERROR`).
4. The frontend polls `GET /api/submissions/:id` until the verdict is final.
5. On `ACCEPTED`, progress, points, streak, leaderboard row and (for live contests) contest score are updated.

Sandbox container settings (`backend/src/judge/sandbox.js`): no network, non-root user, read-only root filesystem, all capabilities dropped, `no-new-privileges`, memory limit with swap disabled, 1 CPU, 128 PID limit, small `tmpfs` for `/work`, hard `timeout` per run, auto-removed on exit.

**Known trade-off:** the backend container mounts the host Docker socket to start sandboxes, which is root-equivalent on the host if the backend itself is compromised. For a public deployment, run the judge worker as a separate service on its own machine, or use a rootless/remote Docker daemon.

## Run (Docker only, nothing to install on Windows)

Requires Docker Desktop. No `npm install` is needed on your machine, so Windows Application Control never sees a native binary.

```bash
docker compose up --build
```

The first build takes a few minutes. Then open http://localhost:5173.

Admin login: `admin@codearena.local` / `Admin@12345` (from `.env`; change it). On start the backend creates the tables with `prisma db push`, loads the seed data (15 problems and a sample contest, safe to repeat), and starts the API and judge worker.

After editing code, run `docker compose up --build` again. To reset the database: `docker compose down -v`.

## Local development (optional)

```bash
docker compose up -d postgres redis
docker compose build judge-image
cd backend && npm install && npx prisma db push && npm run db:seed && npm run dev
cd frontend && npm install && npm run dev
```

Set `DATABASE_URL=postgresql://codearena:change-me@localhost:5432/codearena` in `.env` for this mode and expose the postgres and redis ports in `docker-compose.yml`.

## Environment variables

| Name | Purpose |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database credentials used by Compose |
| `DATABASE_URL` | Postgres connection string (used when running the backend outside Compose) |
| `REDIS_URL` | Redis connection for BullMQ |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing secret and lifetime |
| `CORS_ORIGIN` | Allowed browser origin |
| `JUDGE_IMAGE`, `JUDGE_CONCURRENCY` | Sandbox image name and parallel judge jobs |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed script |

## API

All routes are under `/api`. Authenticated routes need `Authorization: Bearer <token>`. Errors return `{ "error": "message", "details"?: {...} }`.

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | – | Create account, returns `{ token, user }` |
| POST | `/auth/login` | – | Log in, returns `{ token, user }` |
| GET | `/auth/me` | user | Current user |
| GET | `/problems` | optional | List with `search`, `difficulty`, `tag`, `sort` (`newest`, `acceptance`, `popularity`), `page`, `pageSize`; includes solved status when logged in |
| GET | `/problems/tags` | – | All topic tags |
| GET | `/problems/:slug` | – | One problem (hidden test cases are never returned) |
| POST | `/submissions/run` | user | Run code on the sample or custom `input`; returns stdout, stderr, status, time, memory |
| POST | `/submissions` | user | Submit for judging, returns `202 { id }`; optional `contestId` |
| GET | `/submissions` | user | Own history, filter by `verdict`, `problemSlug`, `page` |
| GET | `/submissions/:id` | user | One submission with code and verdict |
| GET | `/leaderboard` | – | Ranking, `sort` = `points` / `solved` / `contest`, `page` |
| GET | `/me/stats` | user | Dashboard data: solved breakdown, streak, rank, 7-day activity, recent, recommended |
| GET/PATCH | `/me/profile` | user | View or update username and avatar URL |
| GET | `/me/notifications` | user | Latest notifications |
| POST | `/me/notifications/read` | user | Mark all as read |
| GET | `/contests`, `/contests/:id` | optional | Contest list; detail with problems (after start) and standings |
| POST | `/contests/:id/join` | user | Join a contest |
| GET | `/admin/stats` | admin | Users, problems, submissions, verdict counts, queue counts |
| GET/POST | `/admin/problems` | admin | List, create (with tags and test cases) |
| GET/PUT/DELETE | `/admin/problems/:id` | admin | Read (includes hidden tests), replace, delete |
| GET | `/admin/users` | admin | All users |
| PATCH/DELETE | `/admin/users/:id` | admin | Change role, delete |
| GET | `/admin/submissions` | admin | Latest submissions across users |
| GET | `/admin/jobs` | admin | Judge queue counts and jobs |
| GET/POST/DELETE | `/admin/contests` | admin | Manage contests |

## Project layout

```
backend/
  prisma/        schema, seed, generated problem set
  src/judge/     sandbox (Docker), judge logic, BullMQ queue
  src/routes/    one file per API area
  src/middleware auth, validation, error handling
frontend/src/
  pages/         one file per screen (admin/ for the admin panel)
  components/    shared UI primitives
  lib/           API client, auth context, fetch hook
judge/           Dockerfile for the sandbox image (g++, OpenJDK 17, Node 20)
```

## Adding problems

Use **Admin → Problems → New problem**. Programs read stdin and write stdout, so one set of test cases works for all three languages. Mark the first case as visible and the rest as hidden.
