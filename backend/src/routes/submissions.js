import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { HttpError, asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { judgeQueue } from "../judge/queue.js";
import { runCustom } from "../judge/judge.js";

const router = Router();
router.use(requireAuth);

const codeSchema = z.object({
  problemSlug: z.string().max(100),
  language: z.enum(["CPP", "JAVA", "JAVASCRIPT"]),
  code: z.string().min(1).max(60_000),
  contestId: z.string().optional(),
});
const runSchema = codeSchema.extend({ input: z.string().max(100_000).optional() });
const listSchema = z.object({
  verdict: z.string().optional(),
  problemSlug: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
});

async function findProblem(slug, language) {
  const problem = await prisma.problem.findUnique({ where: { slug } });
  if (!problem?.isPublished) throw new HttpError(404, "Problem not found.");
  if (!problem.languages.includes(language)) throw new HttpError(400, "Language not supported for this problem.");
  return problem;
}

router.post("/run", rateLimit({ windowMs: 60_000, limit: 15 }), validate(runSchema), asyncHandler(async (req, res) => {
  const problem = await findProblem(req.body.problemSlug, req.body.language);
  const customInput = req.body.input !== undefined;
  const result = await runCustom({
    language: req.body.language,
    code: req.body.code,
    input: customInput ? req.body.input : problem.sampleInput,
    problem,
  });
  res.json({ ...result, expected: customInput ? null : problem.sampleOutput });
}));

router.post("/", rateLimit({ windowMs: 60_000, limit: 10 }), validate(codeSchema), asyncHandler(async (req, res) => {
  const { problemSlug, language, code, contestId } = req.body;
  const problem = await findProblem(problemSlug, language);

  if (contestId) {
    const entry = await prisma.contestParticipant.findUnique({
      where: { contestId_userId: { contestId, userId: req.user.id } },
      include: { contest: true },
    });
    const now = new Date();
    if (!entry || now < entry.contest.startsAt || now > entry.contest.endsAt) {
      throw new HttpError(403, "This contest is not open for your account.");
    }
  }

  const submission = await prisma.submission.create({
    data: { userId: req.user.id, problemId: problem.id, language, code, contestId },
  });
  await judgeQueue.add("judge", { submissionId: submission.id }, { attempts: 1, removeOnComplete: 1000, removeOnFail: 1000 });
  res.status(202).json({ id: submission.id, verdict: submission.verdict });
}));

router.get("/", validate(listSchema, "query"), asyncHandler(async (req, res) => {
  const { verdict, problemSlug, page } = req.query;
  const where = {
    userId: req.user.id,
    ...(verdict && { verdict }),
    ...(problemSlug && { problem: { slug: problemSlug } }),
  };
  const [total, items] = await Promise.all([
    prisma.submission.count({ where }),
    prisma.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 20,
      take: 20,
      select: { id: true, language: true, verdict: true, timeMs: true, memoryKb: true, createdAt: true, problem: { select: { slug: true, title: true } } },
    }),
  ]);
  res.json({ total, page, pageSize: 20, items });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const submission = await prisma.submission.findFirst({
    where: { id: req.params.id, ...(req.user.role === "ADMIN" ? {} : { userId: req.user.id }) },
    include: { problem: { select: { slug: true, title: true } } },
  });
  if (!submission) throw new HttpError(404, "Submission not found.");
  res.json({ submission });
}));

export default router;
