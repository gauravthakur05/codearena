import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { asyncHandler } from "../lib/http.js";
import { validate } from "../middleware/validate.js";

const router = Router();
const querySchema = z.object({
  sort: z.enum(["points", "solved", "contest"]).default("points"),
  page: z.coerce.number().int().min(1).default(1),
});

const orderings = {
  points: [{ totalPoints: "desc" }, { problemsSolved: "desc" }],
  solved: [{ problemsSolved: "desc" }, { totalPoints: "desc" }],
  contest: [{ contestScore: "desc" }, { totalPoints: "desc" }],
};

router.get("/", validate(querySchema, "query"), asyncHandler(async (req, res) => {
  const { sort, page } = req.query;
  const pageSize = 25;
  const [total, rows] = await Promise.all([
    prisma.leaderboardEntry.count(),
    prisma.leaderboardEntry.findMany({
      orderBy: orderings[sort],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { username: true, avatarUrl: true, currentStreak: true } } },
    }),
  ]);
  res.json({
    total,
    page,
    pageSize,
    items: rows.map((row, i) => ({
      rank: (page - 1) * pageSize + i + 1,
      username: row.user.username,
      avatarUrl: row.user.avatarUrl,
      streak: row.user.currentStreak,
      problemsSolved: row.problemsSolved,
      totalPoints: row.totalPoints,
      contestScore: row.contestScore,
    })),
  });
}));

export default router;
