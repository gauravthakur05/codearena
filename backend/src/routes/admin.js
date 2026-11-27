import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { HttpError, asyncHandler } from "../lib/http.js";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { judgeQueue } from "../judge/queue.js";

const router = Router();
router.use(requireAdmin);

const testCaseSchema = z.object({
  input: z.string().max(1_000_000),
  expectedOutput: z.string().max(1_000_000),
  isHidden: z.boolean().default(true),
});

const problemSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(80),
  title: z.string().trim().min(2).max(120),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  description: z.string().min(1),
  inputFormat: z.string().min(1),
  outputFormat: z.string().min(1),
  constraints: z.string().min(1),
  sampleInput: z.string(),
  sampleOutput: z.string(),
  explanation: z.string().nullable().optional(),
  timeLimitMs: z.number().int().min(100).max(10_000).default(2000),
  memoryLimitMb: z.number().int().min(32).max(1024).default(256),
  points: z.number().int().min(1).max(500).default(10),
  languages: z.array(z.enum(["CPP", "JAVA", "JAVASCRIPT"])).min(1).default(["CPP", "JAVA", "JAVASCRIPT"]),
  isPublished: z.boolean().default(true),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  testCases: z.array(testCaseSchema).min(1),
});

const contestSchema = z.object({
  title: z.string().trim().min(3).max(120),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  problems: z.array(z.object({ slug: z.string(), points: z.number().int().min(1).max(1000).default(100) })).min(1),
}).refine((c) => c.endsAt > c.startsAt, { message: "End time must be after start time", path: ["endsAt"] });

const rolePatch = z.object({ role: z.enum(["USER", "ADMIN"]) });

const toData = ({ tags, testCases, ...rest }) => ({
  ...rest,
  tags: { create: tags.map((name) => ({ name })) },
  testCases: { create: testCases.map((t, position) => ({ ...t, position })) },
});

router.get("/stats", asyncHandler(async (_req, res) => {
  const dayAgo = new Date(Date.now() - 86_400_000);
  const [users, problems, submissions, today, verdicts, queue] = await Promise.all([
    prisma.user.count(),
    prisma.problem.count(),
    prisma.submission.count(),
    prisma.submission.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.submission.groupBy({ by: ["verdict"], _count: true }),
    judgeQueue.getJobCounts("waiting", "active", "failed", "completed"),
  ]);
  res.json({ users, problems, submissions, submissionsToday: today, verdicts: verdicts.map((v) => ({ verdict: v.verdict, count: v._count })), queue });
}));

router.get("/problems", asyncHandler(async (_req, res) => {
  const items = await prisma.problem.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, slug: true, title: true, difficulty: true, isPublished: true, _count: { select: { testCases: true, submissions: true } } },
  });
  res.json({ items });
}));

// Unlike the public endpoint, this returns hidden test cases so admins can edit them.
router.get("/problems/:id", asyncHandler(async (req, res) => {
  const problem = await prisma.problem.findUnique({
    where: { id: req.params.id },
    include: { tags: true, testCases: { orderBy: { position: "asc" } } },
  });
  if (!problem) throw new HttpError(404, "Problem not found.");
  res.json({ problem: { ...problem, tags: problem.tags.map((t) => t.name) } });
}));

router.post("/problems", validate(problemSchema), asyncHandler(async (req, res) => {
  const problem = await prisma.problem.create({ data: toData(req.body) });
  res.status(201).json({ id: problem.id });
}));

router.put("/problems/:id", validate(problemSchema), asyncHandler(async (req, res) => {
  const { id } = req.params;
  // Tags and test cases are replaced wholesale so the edit form stays the single source of truth.
  await prisma.$transaction([
    prisma.problemTag.deleteMany({ where: { problemId: id } }),
    prisma.testCase.deleteMany({ where: { problemId: id } }),
    prisma.problem.update({ where: { id }, data: toData(req.body) }),
  ]);
  res.status(204).end();
}));

router.delete("/problems/:id", asyncHandler(async (req, res) => {
  await prisma.problem.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

router.get("/users", asyncHandler(async (_req, res) => {
  const items = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, username: true, email: true, role: true, points: true, createdAt: true, _count: { select: { submissions: true } } },
  });
  res.json({ items });
}));

router.patch("/users/:id", validate(rolePatch), asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, "You cannot change your own role.");
  await prisma.user.update({ where: { id: req.params.id }, data: { role: req.body.role } });
  res.status(204).end();
}));

router.delete("/users/:id", asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, "You cannot delete your own account.");
  await prisma.user.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

router.get("/submissions", asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const items = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * 30,
    take: 30,
    select: { id: true, verdict: true, language: true, timeMs: true, createdAt: true, user: { select: { username: true } }, problem: { select: { title: true } } },
  });
  res.json({ items, page });
}));

router.get("/jobs", asyncHandler(async (_req, res) => {
  const [counts, jobs] = await Promise.all([
    judgeQueue.getJobCounts("waiting", "active", "completed", "failed"),
    judgeQueue.getJobs(["active", "waiting", "failed"], 0, 19),
  ]);
  res.json({
    counts,
    jobs: jobs.map((j) => ({ id: j.id, submissionId: j.data.submissionId, state: j.failedReason ? "failed" : j.processedOn ? "active" : "waiting", failedReason: j.failedReason ?? null, timestamp: j.timestamp })),
  });
}));

router.get("/contests", asyncHandler(async (_req, res) => {
  const items = await prisma.contest.findMany({ orderBy: { startsAt: "desc" }, include: { _count: { select: { participants: true, problems: true } } } });
  res.json({ items });
}));

router.post("/contests", validate(contestSchema), asyncHandler(async (req, res) => {
  const { problems, ...data } = req.body;
  const found = await prisma.problem.findMany({ where: { slug: { in: problems.map((p) => p.slug) } }, select: { id: true, slug: true } });
  if (found.length !== problems.length) throw new HttpError(400, "One or more problem slugs do not exist.");
  const idBySlug = new Map(found.map((p) => [p.slug, p.id]));
  const contest = await prisma.contest.create({
    data: { ...data, problems: { create: problems.map((p) => ({ problemId: idBySlug.get(p.slug), points: p.points })) } },
  });
  res.status(201).json({ id: contest.id });
}));

router.delete("/contests/:id", asyncHandler(async (req, res) => {
  await prisma.contest.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

export default router;
