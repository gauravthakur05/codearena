import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import extraProblems from "./problemSet.js";

const prisma = new PrismaClient();
const ALL_LANGUAGES = ["CPP", "JAVA", "JAVASCRIPT"];

// Programs read from stdin and write to stdout, so one test set works for every language.
const problems = [
  ...extraProblems,
  {
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "EASY",
    tags: ["Arrays", "Searching"],
    description: "Given an array of integers and a target, find the two distinct indices whose values add up to the target. Exactly one valid pair exists.",
    inputFormat: "Line 1: n and target. Line 2: n space-separated integers.",
    outputFormat: "Two indices (0-based) in ascending order, separated by a space.",
    constraints: "2 <= n <= 10^5\n-10^9 <= a[i], target <= 10^9",
    sampleInput: "4 9\n2 7 11 15",
    sampleOutput: "0 1",
    explanation: "a[0] + a[1] = 2 + 7 = 9.",
    tests: [
      ["4 9\n2 7 11 15", "0 1"],
      ["3 6\n3 2 4", "1 2"],
      ["2 6\n3 3", "0 1"],
      ["5 -8\n-1 -2 -3 -4 -5", "2 4"],
    ],
  },
  {
    slug: "reverse-words",
    title: "Reverse Words",
    difficulty: "EASY",
    tags: ["Strings"],
    description: "Reverse the order of the words in a sentence. Words are separated by single spaces.",
    inputFormat: "One line of lowercase words separated by single spaces.",
    outputFormat: "The words in reverse order, separated by single spaces.",
    constraints: "1 <= length of line <= 10^5",
    sampleInput: "the sky is blue",
    sampleOutput: "blue is sky the",
    explanation: null,
    tests: [
      ["the sky is blue", "blue is sky the"],
      ["hello", "hello"],
      ["a b c d e", "e d c b a"],
    ],
  },
  {
    slug: "binary-search-index",
    title: "Binary Search",
    difficulty: "EASY",
    tags: ["Binary Search", "Searching"],
    description: "Given a sorted array of distinct integers and a target, print the index of the target or -1 if it is not present. Aim for O(log n).",
    inputFormat: "Line 1: n and target. Line 2: n sorted integers.",
    outputFormat: "The 0-based index, or -1.",
    constraints: "1 <= n <= 10^6\n-10^9 <= a[i], target <= 10^9",
    sampleInput: "6 9\n-1 0 3 5 9 12",
    sampleOutput: "4",
    explanation: "9 is at index 4.",
    tests: [
      ["6 9\n-1 0 3 5 9 12", "4"],
      ["6 2\n-1 0 3 5 9 12", "-1"],
      ["1 5\n5", "0"],
    ],
  },
  {
    slug: "max-subarray-sum",
    title: "Maximum Subarray Sum",
    difficulty: "MEDIUM",
    tags: ["Arrays", "Dynamic Programming"],
    description: "Find the contiguous, non-empty subarray with the largest sum and print that sum.",
    inputFormat: "Line 1: n. Line 2: n integers.",
    outputFormat: "A single integer.",
    constraints: "1 <= n <= 10^5\n-10^4 <= a[i] <= 10^4",
    sampleInput: "9\n-2 1 -3 4 -1 2 1 -5 4",
    sampleOutput: "6",
    explanation: "The subarray [4, -1, 2, 1] sums to 6.",
    tests: [
      ["9\n-2 1 -3 4 -1 2 1 -5 4", "6"],
      ["1\n-7", "-7"],
      ["5\n5 4 -1 7 8", "23"],
    ],
  },
];

async function seedSampleContest() {
  if (await prisma.contest.findFirst({ where: { title: "Weekly Warm-up" } })) return;
  const picks = await prisma.problem.findMany({ where: { slug: { in: ["two-sum", "coin-change", "activity-selection"] } } });
  await prisma.contest.create({
    data: {
      title: "Weekly Warm-up",
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 7 * 86_400_000),
      problems: { create: picks.map((p, i) => ({ problemId: p.id, points: 100 * (i + 1) })) },
    },
  });
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        username: "admin",
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 12),
        role: "ADMIN",
        leaderboard: { create: {} },
      },
    });
  }

  for (const { tags, tests, ...problem } of problems) {
    const points = { EASY: 10, MEDIUM: 20, HARD: 40 }[problem.difficulty];
    await prisma.problem.upsert({
      where: { slug: problem.slug },
      update: {},
      create: {
        ...problem,
        points,
        languages: ALL_LANGUAGES,
        tags: { create: tags.map((name) => ({ name })) },
        testCases: {
          create: tests.map(([input, expectedOutput], position) => ({
            input,
            expectedOutput,
            position,
            isHidden: position > 0, // the first case mirrors the sample
          })),
        },
      },
    });
  }
  await seedSampleContest();
  console.log(`Seeded ${problems.length} problems`);
}

main().finally(() => prisma.$disconnect());
