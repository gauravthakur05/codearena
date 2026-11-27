import app from "./app.js";
import { startJudgeWorker } from "./judge/queue.js";

for (const name of ["DATABASE_URL", "JWT_SECRET"]) {
  if (!process.env[name]) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

const port = process.env.PORT ?? 4000;
app.listen(port, () => console.log(`API listening on :${port}`));
startJudgeWorker();
