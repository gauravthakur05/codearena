# CodeArena

**An online judge for practicing data structures and algorithms.** Write a solution in C++, Java or JavaScript, submit it, and get a verdict from hidden test cases that run inside an isolated Docker container.

Practice problems by topic, track your streak and ranking, compete in timed contests, and manage the whole platform from an admin panel.

## Features

- **Code workspace:** Monaco editor with syntax highlighting, themes, adjustable font size and formatting. Run against the sample or your own input, or submit against hidden tests.
- **Automated judging:** compile errors, runtime errors, time and memory limits, wrong answer and accepted, with execution time and memory for each submission.
- **Problem library:** 15 seeded problems across arrays, strings, searching, sorting, binary search, linked lists, trees, graphs, dynamic programming and greedy. Search, filter by difficulty and topic, sort by acceptance or popularity, and track solved and attempted status.
- **Dashboard:** problems solved by difficulty, current streak, global rank, 7-day activity chart, recent submissions and recommended problems.
- **Contests:** join a live contest, solve its problems for points, and follow the standings.
- **Leaderboard:** rank by points, problems solved or contest score, with pagination.
- **Admin panel:** create, edit and delete problems and test cases (hidden or visible), manage users and roles, review all submissions, watch the judge queue, and see platform stats.

## How it works

```
Browser (React)
     |
     |  REST + JWT
     v
Express API ----> PostgreSQL (Prisma)
     |
     |  enqueue submission
     v
Redis / BullMQ ----> Judge worker ----> Docker sandbox (one per submission)
                                          compile -> run each test case -> verdict
```

1. `POST /api/submissions` stores the submission as `PENDING` and adds a job to the BullMQ queue.
2. A worker starts a sandbox container, writes the code into it, compiles it (C++ and Java), and runs each test case with the input on stdin.
3. Output is compared with the expected output, ignoring trailing whitespace on each line. The first failing case stops the run.
4. The frontend polls the submission until the verdict is final.
5. On `ACCEPTED`, points, streak, leaderboard and contest score are updated.

### Sandbox limits

Each submission runs in a throwaway container with:

- no network access
- a non-root user and a read-only root filesystem
- all Linux capabilities dropped and `no-new-privileges` set
- a memory limit with swap disabled, 1 CPU and a 128 process limit
- a small temporary `/work` directory for the code
- a hard timeout per test case
- automatic removal when the run finishes

> **Security note:** the backend container mounts the host Docker socket so it can start sandboxes. If the backend were compromised, that is equivalent to root access on the host. This is fine for local use and demos. For a public deployment, run the judge worker on a separate machine or use a rootless or remote Docker daemon.

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Monaco Editor, React Router, Axios, Recharts |
| Backend | Node.js, Express, JWT, bcryptjs, Zod, Helmet, express-rate-limit |
| Data | PostgreSQL, Prisma |
| Queue | Redis, BullMQ |
| Execution | Docker (g++, OpenJDK 17, Node.js 20) |

## Quick start

You only need [Docker Desktop](https://www.docker.com/products/docker-desktop). Nothing else has to be installed on your machine.

```bash
git clone https://github.com/gauravthakur05/codearena.git
cd codearena
cp .env.example .env
docker compose up --build
```

The first build takes a few minutes. When the log shows `API listening on :4000`, open:

- App: http://localhost:5173
- API health check: http://localhost:4000/api/health

**Admin login** (from `.env`, change it before deploying anywhere public):

- Email: `admin@codearena.local`
- Password: `Admin@12345`

On start, the backend creates the tables, loads the seed data (safe to repeat) and starts the API and the judge worker.

Useful commands:

```bash
docker compose up -d              # start in the background
docker compose down               # stop (data is kept)
docker compose down -v            # stop and reset the database
docker compose logs -f backend    # follow backend logs
```

After changing code, run `docker compose up --build` again.

## Configuration

Set these in `.env` (see `.env.example`).

| Name | Purpose |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database credentials used by Compose |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing secret and lifetime. Use a long random secret. |
| `CORS_ORIGIN` | Allowed browser origin |
| `JUDGE_IMAGE`, `JUDGE_CONCURRENCY` | Sandbox image name and number of parallel judge jobs |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed script |
| `DATABASE_URL`, `REDIS_URL` | Only needed when running the backend outside Docker |

## Local development without Docker for the app

Postgres, Redis and the judge image still run in Docker:

```bash
docker compose up -d postgres redis
docker compose build judge-image
```

Expose the `5432` and `6379` ports in `docker-compose.yml` and set `DATABASE_URL` and `REDIS_URL` in `.env` to `localhost`. Then:

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173, proxies /api to :4000
```

## API

All routes are under `/api`. Protected routes need `Authorization: Bearer <token>`. Errors return `{ "error": "message" }`, with `details` for validation errors.

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Create an account. Returns `{ token, user }`. |
| POST | `/auth/login` | public | Log in. Returns `{ token, user }`. |
| GET | `/auth/me` | user | Current user |
| GET | `/problems` | public | List with `search`, `difficulty`, `tag`, `sort`, `page`, `pageSize`. Includes solved status when logged in. |
| GET | `/problems/tags` | public | All topic tags |
| GET | `/problems/:slug` | public | One problem. Hidden test cases are never returned. |
| POST | `/submissions/run` | user | Run code on the sample or a custom `input` |
| POST | `/submissions` | user | Submit for judging. Returns `202 { id }`. Optional `contestId`. |
| GET | `/submissions` | user | Own history, filter by `verdict`, `problemSlug`, `page` |
| GET | `/submissions/:id` | user | One submission with code and verdict |
| GET | `/leaderboard` | public | Ranking, `sort` is `points`, `solved` or `contest` |
| GET | `/me/stats` | user | Dashboard data |
| GET, PATCH | `/me/profile` | user | View or update username and avatar |
| GET | `/me/notifications` | user | Latest notifications |
| POST | `/me/notifications/read` | user | Mark all as read |
| GET | `/contests`, `/contests/:id` | public | Contest list, and details with standings |
| POST | `/contests/:id/join` | user | Join a contest |
| GET | `/admin/stats` | admin | Platform and queue statistics |
| GET, POST | `/admin/problems` | admin | List and create problems with tags and test cases |
| GET, PUT, DELETE | `/admin/problems/:id` | admin | Read (with hidden tests), replace, delete |
| GET | `/admin/users` | admin | All users |
| PATCH, DELETE | `/admin/users/:id` | admin | Change role, delete |
| GET | `/admin/submissions` | admin | Latest submissions from all users |
| GET | `/admin/jobs` | admin | Judge queue counts and jobs |
| GET, POST, DELETE | `/admin/contests` | admin | Manage contests |

## Project structure

```
backend/
  prisma/          schema, seed script, generated problem set
  src/judge/       Docker sandbox, judging logic, BullMQ queue
  src/routes/      one file per API area
  src/middleware/  auth, validation, error handling
frontend/src/
  pages/           one file per screen (admin/ for the admin panel)
  components/      shared UI pieces
  lib/             API client, auth context, data-fetching hook
judge/             Dockerfile for the sandbox image
docker-compose.yml
```

## Adding a problem

Go to **Admin → Problems → New problem**. Programs read from stdin and write to stdout, so one set of test cases works for all three languages. Make the first test case visible and the rest hidden.

## Known limitations

- There are no automated tests yet.
- Memory is read from the container's cgroup, so it includes compilation and shows the highest value across test cases.
- Notifications have an API but nothing creates them yet, and there is no UI for them.
- The sandbox needs the Docker socket (see the security note above).

## Roadmap

- Automated tests for the API and the judge
- Separate judge worker service for safer deployment
- Notifications for accepted solutions and contest events
- More languages (Python, Go)
- Editorial and discussion pages for each problem

## Author

Built by [Gaurav Thakur](https://github.com/gauravthakur05). If you find a bug or have an idea, open an issue.

If CodeArena helped you learn something, a star on the repo is appreciated.
