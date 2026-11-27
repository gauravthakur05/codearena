import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { judgeSubmission } from "./judge.js";

const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", { maxRetriesPerRequest: null });

export const judgeQueue = new Queue("judge", { connection });

export function startJudgeWorker() {
  const worker = new Worker("judge", (job) => judgeSubmission(job.data.submissionId), {
    connection,
    concurrency: Number(process.env.JUDGE_CONCURRENCY ?? 2),
  });
  worker.on("failed", (job, error) => console.error(`Judge job ${job?.id} failed:`, error.message));
  return worker;
}
