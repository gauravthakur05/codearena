import { prisma } from "../lib/db.js";
import { createSandbox } from "./sandbox.js";

const normalize = (text) => text.replace(/\r/g, "").split("\n").map((line) => line.trimEnd()).join("\n").trim();

export async function runCustom({ language, code, input, problem }) {
  const sandbox = await createSandbox(language, problem.memoryLimitMb);
  try {
    const compiled = await sandbox.prepare(code);
    if (!compiled.ok) return { status: "COMPILATION_ERROR", stderr: compiled.output };
    return await sandbox.runCase(input, problem.timeLimitMs);
  } finally {
    await sandbox.destroy();
  }
}

export async function judgeSubmission(submissionId) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { problem: { include: { testCases: { orderBy: { position: "asc" } } } } },
  });
  if (!submission) return;
  await prisma.submission.update({ where: { id: submissionId }, data: { verdict: "RUNNING" } });

  const { problem } = submission;
  const result = { verdict: "ACCEPTED", timeMs: 0, memoryKb: null, failedCase: null, errorOutput: null };
  const sandbox = await createSandbox(submission.language, problem.memoryLimitMb);

  try {
    const compiled = await sandbox.prepare(submission.code);
    if (!compiled.ok) {
      result.verdict = "COMPILATION_ERROR";
      result.errorOutput = compiled.output.slice(0, 4000);
    } else {
      for (const [index, testCase] of problem.testCases.entries()) {
        const run = await sandbox.runCase(testCase.input, problem.timeLimitMs);
        result.timeMs = Math.max(result.timeMs, run.timeMs);
        result.memoryKb = run.memoryKb;
        if (run.status !== "OK") {
          Object.assign(result, { verdict: run.status, failedCase: index + 1, errorOutput: run.stderr.slice(0, 4000) });
          break;
        }
        if (normalize(run.stdout) !== normalize(testCase.expectedOutput)) {
          Object.assign(result, { verdict: "WRONG_ANSWER", failedCase: index + 1 });
          break;
        }
      }
    }
  } catch (error) {
    console.error("Judge failure", error);
    result.verdict = "INTERNAL_ERROR";
  } finally {
    await sandbox.destroy();
  }

  await prisma.submission.update({ where: { id: submissionId }, data: result });
  if (result.verdict === "INTERNAL_ERROR") return;
  await recordProgress(submission, result.verdict === "ACCEPTED");
  if (result.verdict === "ACCEPTED" && submission.contestId) await recordContestScore(submission);
}

async function recordProgress({ userId, problem }, accepted) {
  const key = { userId_problemId: { userId, problemId: problem.id } };
  const existing = await prisma.userProgress.findUnique({ where: key });
  if (existing?.status === "SOLVED") return;

  if (!accepted) {
    await prisma.userProgress.upsert({
      where: key,
      update: { attempts: { increment: 1 } },
      create: { userId, problemId: problem.id, status: "ATTEMPTED" },
    });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const dayMs = 86_400_000;
  const today = new Date().setHours(0, 0, 0, 0);
  const last = user.lastSolvedAt ? new Date(user.lastSolvedAt).setHours(0, 0, 0, 0) : null;
  const streak = last === today ? user.currentStreak : last === today - dayMs ? user.currentStreak + 1 : 1;

  await prisma.$transaction([
    prisma.userProgress.upsert({
      where: key,
      update: { status: "SOLVED", solvedAt: new Date() },
      create: { userId, problemId: problem.id, status: "SOLVED", solvedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { points: { increment: problem.points }, currentStreak: streak, lastSolvedAt: new Date() },
    }),
    prisma.leaderboardEntry.upsert({
      where: { userId },
      update: { problemsSolved: { increment: 1 }, totalPoints: { increment: problem.points } },
      create: { userId, problemsSolved: 1, totalPoints: problem.points },
    }),
  ]);
}

// A problem scores once per contest, no matter how many times it was already solved in practice.
async function recordContestScore({ id, userId, contestId, problemId }) {
  const alreadyScored = await prisma.submission.count({
    where: { userId, contestId, problemId, verdict: "ACCEPTED", id: { not: id } },
  });
  if (alreadyScored) return;
  const [contest, entry] = await Promise.all([
    prisma.contest.findUnique({ where: { id: contestId } }),
    prisma.contestProblem.findUnique({ where: { contestId_problemId: { contestId, problemId } } }),
  ]);
  if (!contest || !entry || new Date() > contest.endsAt) return;
  const minutes = Math.floor((Date.now() - contest.startsAt.getTime()) / 60_000);
  await prisma.$transaction([
    prisma.contestParticipant.update({
      where: { contestId_userId: { contestId, userId } },
      data: { score: { increment: entry.points }, penaltyMin: { increment: minutes } },
    }),
    prisma.leaderboardEntry.update({ where: { userId }, data: { contestScore: { increment: entry.points } } }),
  ]);
}
