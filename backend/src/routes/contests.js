import { Router } from "express";
import { prisma } from "../lib/db.js";
import { HttpError, asyncHandler } from "../lib/http.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const router = Router();

const phase = (c, now = new Date()) => (now < c.startsAt ? "UPCOMING" : now > c.endsAt ? "ENDED" : "LIVE");

router.get("/", optionalAuth, asyncHandler(async (req, res) => {
  const contests = await prisma.contest.findMany({
    orderBy: { startsAt: "desc" },
    include: { _count: { select: { participants: true, problems: true } } },
  });
  const joined = req.user
    ? new Set((await prisma.contestParticipant.findMany({ where: { userId: req.user.id }, select: { contestId: true } })).map((p) => p.contestId))
    : new Set();
  res.json({ items: contests.map((c) => ({ ...c, phase: phase(c), joined: joined.has(c.id) })) });
}));

router.get("/:id", optionalAuth, asyncHandler(async (req, res) => {
  const contest = await prisma.contest.findUnique({
    where: { id: req.params.id },
    include: { problems: { include: { problem: { select: { slug: true, title: true, difficulty: true } } } } },
  });
  if (!contest) throw new HttpError(404, "Contest not found.");
  const current = phase(contest);
  const standings = await prisma.contestParticipant.findMany({
    where: { contestId: contest.id },
    orderBy: [{ score: "desc" }, { penaltyMin: "asc" }],
    take: 50,
    include: { user: { select: { username: true } } },
  });
  const joined = req.user
    ? !!(await prisma.contestParticipant.findUnique({ where: { contestId_userId: { contestId: contest.id, userId: req.user.id } } }))
    : false;
  res.json({
    contest: {
      id: contest.id, title: contest.title, startsAt: contest.startsAt, endsAt: contest.endsAt, phase: current, joined,
      // Problems stay hidden until the contest starts.
      problems: current === "UPCOMING" ? [] : contest.problems.map((p) => ({ ...p.problem, points: p.points })),
    },
    standings: standings.map((s, i) => ({ rank: i + 1, username: s.user.username, score: s.score, penaltyMin: s.penaltyMin })),
  });
}));

router.post("/:id/join", requireAuth, asyncHandler(async (req, res) => {
  const contest = await prisma.contest.findUnique({ where: { id: req.params.id } });
  if (!contest) throw new HttpError(404, "Contest not found.");
  if (phase(contest) === "ENDED") throw new HttpError(400, "This contest has ended.");
  await prisma.contestParticipant.upsert({
    where: { contestId_userId: { contestId: contest.id, userId: req.user.id } },
    update: {},
    create: { contestId: contest.id, userId: req.user.id },
  });
  res.status(204).end();
}));

export default router;
