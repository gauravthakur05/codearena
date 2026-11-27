import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { asyncHandler } from "../lib/http.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const profileSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/).optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
});

async function globalRank(userId) {
  const entry = await prisma.leaderboardEntry.findUnique({ where: { userId } });
  if (!entry) return null;
  const ahead = await prisma.leaderboardEntry.count({ where: { totalPoints: { gt: entry.totalPoints } } });
  return ahead + 1;
}

async function weeklyActivity(userId) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);
  const rows = await prisma.submission.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true, verdict: true } });
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(since);
    day.setDate(since.getDate() + i);
    const key = day.toDateString();
    const sameDay = rows.filter((r) => r.createdAt.toDateString() === key);
    return {
      day: day.toLocaleDateString("en-US", { weekday: "short" }),
      submissions: sameDay.length,
      accepted: sameDay.filter((r) => r.verdict === "ACCEPTED").length,
    };
  });
}

router.get("/stats", asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const [user, solved, recent, attempted, rank, activity, totals] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.userProgress.findMany({ where: { userId, status: "SOLVED" }, select: { problem: { select: { difficulty: true } } } }),
    prisma.submission.findMany({
      where: { userId }, orderBy: { createdAt: "desc" }, take: 6,
      select: { id: true, verdict: true, language: true, createdAt: true, problem: { select: { slug: true, title: true } } },
    }),
    prisma.userProgress.findMany({
      where: { userId, status: "ATTEMPTED" }, take: 5,
      select: { attempts: true, problem: { select: { slug: true, title: true, difficulty: true } } },
    }),
    globalRank(userId),
    weeklyActivity(userId),
    prisma.submission.groupBy({ by: ["verdict"], where: { userId }, _count: true }),
  ]);

  const breakdown = { EASY: 0, MEDIUM: 0, HARD: 0 };
  solved.forEach((p) => { breakdown[p.problem.difficulty] += 1; });

  // Recommend unsolved problems close to the difficulty the user is currently solving.
  const level = breakdown.HARD >= 3 ? "HARD" : breakdown.MEDIUM >= 3 || breakdown.EASY >= 3 ? "MEDIUM" : "EASY";
  const seen = await prisma.userProgress.findMany({ where: { userId }, select: { problemId: true } });
  const recommended = await prisma.problem.findMany({
    where: { isPublished: true, difficulty: level, id: { notIn: seen.map((s) => s.problemId) } },
    take: 4,
    select: { slug: true, title: true, difficulty: true, tags: { select: { name: true } } },
  });

  const totalSubmissions = totals.reduce((sum, t) => sum + t._count, 0);
  res.json({
    solved: solved.length,
    breakdown,
    streak: user.currentStreak,
    points: user.points,
    rank,
    totalSubmissions,
    acceptedSubmissions: totals.find((t) => t.verdict === "ACCEPTED")?._count ?? 0,
    activity,
    recent,
    attempted,
    recommended: recommended.map((p) => ({ ...p, tags: p.tags.map((t) => t.name) })),
  });
}));

router.get("/profile", asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  res.json({ user: { id: user.id, username: user.username, email: user.email, avatarUrl: user.avatarUrl, role: user.role, createdAt: user.createdAt } });
}));

router.patch("/profile", validate(profileSchema), asyncHandler(async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.user.id }, data: req.body });
  res.json({ user: { id: user.id, username: user.username, email: user.email, avatarUrl: user.avatarUrl, role: user.role } });
}));

router.get("/notifications", asyncHandler(async (req, res) => {
  const items = await prisma.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: "desc" }, take: 20 });
  res.json({ items });
}));

router.post("/notifications/read", asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user.id, readAt: null }, data: { readAt: new Date() } });
  res.status(204).end();
}));

export default router;
