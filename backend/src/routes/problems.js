import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { HttpError, asyncHandler } from "../lib/http.js";
import { optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

const listQuery = z.object({
  search: z.string().trim().max(100).optional(),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  tag: z.string().trim().max(40).optional(),
  sort: z.enum(["newest", "acceptance", "popularity"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

async function submissionStats(problemIds) {
  const [totals, accepted] = await Promise.all([
    prisma.submission.groupBy({ by: ["problemId"], where: { problemId: { in: problemIds } }, _count: true }),
    prisma.submission.groupBy({ by: ["problemId"], where: { problemId: { in: problemIds }, verdict: "ACCEPTED" }, _count: true }),
  ]);
  const acceptedById = new Map(accepted.map((row) => [row.problemId, row._count]));
  return new Map(totals.map((row) => [
    row.problemId,
    { submissions: row._count, acceptance: Math.round(((acceptedById.get(row.problemId) ?? 0) / row._count) * 100) },
  ]));
}

router.get("/", optionalAuth, validate(listQuery, "query"), asyncHandler(async (req, res) => {
  const { search, difficulty, tag, sort, page, pageSize } = req.query;
  const where = {
    isPublished: true,
    ...(difficulty && { difficulty }),
    ...(search && { title: { contains: search, mode: "insensitive" } }),
    ...(tag && { tags: { some: { name: { equals: tag, mode: "insensitive" } } } }),
  };

  // Acceptance and popularity come from submissions, so those sorts run in memory
  // over the filtered set. Fine at this scale; move to a materialised column if the library grows.
  const [total, rows] = await Promise.all([
    prisma.problem.count({ where }),
    prisma.problem.findMany({
      where,
      include: { tags: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const stats = await submissionStats(rows.map((p) => p.id));
  const progress = req.user
    ? await prisma.userProgress.findMany({ where: { userId: req.user.id }, select: { problemId: true, status: true } })
    : [];
  const statusById = new Map(progress.map((p) => [p.problemId, p.status]));

  let items = rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    tags: p.tags.map((t) => t.name),
    acceptance: stats.get(p.id)?.acceptance ?? null,
    submissions: stats.get(p.id)?.submissions ?? 0,
    status: statusById.get(p.id) ?? "UNSOLVED",
  }));
  if (sort === "acceptance") items.sort((a, b) => (b.acceptance ?? -1) - (a.acceptance ?? -1));
  if (sort === "popularity") items.sort((a, b) => b.submissions - a.submissions);

  res.json({ total, page, pageSize, items: items.slice((page - 1) * pageSize, page * pageSize) });
}));

router.get("/tags", asyncHandler(async (_req, res) => {
  const tags = await prisma.problemTag.findMany({ distinct: ["name"], select: { name: true }, orderBy: { name: "asc" } });
  res.json({ tags: tags.map((t) => t.name) });
}));

router.get("/:slug", asyncHandler(async (req, res) => {
  const problem = await prisma.problem.findUnique({
    where: { slug: req.params.slug },
    include: { tags: { select: { name: true } } },
  });
  if (!problem?.isPublished) throw new HttpError(404, "Problem not found.");
  // Hidden test cases are never sent to the client; only the sample is exposed.
  const { isPublished, ...visible } = problem;
  res.json({ problem: { ...visible, tags: problem.tags.map((t) => t.name) } });
}));

export default router;
