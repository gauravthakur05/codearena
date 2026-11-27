import Docker from "dockerode";

const docker = new Docker();
const IMAGE = process.env.JUDGE_IMAGE ?? "codearena-judge";
const MAX_OUTPUT = 1_000_000;

const LANGUAGES = {
  CPP: {
    file: "main.cpp",
    compile: "g++ -O2 -std=c++17 -o /work/a.out /work/main.cpp",
    run: () => "/work/a.out",
  },
  JAVA: {
    file: "Main.java",
    compile: "javac -d /work /work/Main.java",
    run: (memMb) => `java -Xmx${memMb}m -cp /work Main`,
    extraMemoryMb: 256, // JVM overhead outside the heap
    extraTimeMs: 1000, // JVM start-up
  },
  JAVASCRIPT: { file: "main.js", run: () => "node /work/main.js" },
};

async function exec(container, cmd, stdin = "") {
  const ex = await container.exec({ Cmd: ["sh", "-c", cmd], AttachStdin: true, AttachStdout: true, AttachStderr: true });
  const stream = await ex.start({ hijack: true, stdin: true });
  let stdout = "";
  let stderr = "";
  docker.modem.demuxStream(
    stream,
    { write: (chunk) => { if (stdout.length < MAX_OUTPUT) stdout += chunk; } },
    { write: (chunk) => { if (stderr.length < MAX_OUTPUT) stderr += chunk; } },
  );
  stream.end(stdin);
  await new Promise((resolve) => { stream.on("end", resolve); stream.on("close", resolve); });
  const { ExitCode } = await ex.inspect();
  return { exitCode: ExitCode, stdout, stderr };
}

export async function createSandbox(language, memoryLimitMb) {
  const lang = LANGUAGES[language];
  const memory = (memoryLimitMb + (lang.extraMemoryMb ?? 0)) * 1024 * 1024;

  const container = await docker.createContainer({
    Image: IMAGE,
    Cmd: ["sleep", "600"],
    User: "node",
    WorkingDir: "/work",
    NetworkDisabled: true,
    HostConfig: {
      Memory: memory,
      MemorySwap: memory,
      NanoCpus: 1_000_000_000,
      PidsLimit: 128,
      ReadonlyRootfs: true,
      CapDrop: ["ALL"],
      SecurityOpt: ["no-new-privileges"],
      AutoRemove: true,
      Tmpfs: {
        "/work": "rw,exec,nosuid,size=64m,uid=1000,gid=1000",
        "/tmp": "rw,noexec,nosuid,size=16m,uid=1000,gid=1000",
      },
    },
  });
  await container.start();

  return {
    async prepare(code) {
      await exec(container, `cat > /work/${lang.file}`, code);
      if (!lang.compile) return { ok: true };
      const result = await exec(container, `timeout -s KILL 30 ${lang.compile}`);
      return result.exitCode === 0 ? { ok: true } : { ok: false, output: result.stderr || result.stdout };
    },

    async runCase(input, timeLimitMs) {
      const limitMs = timeLimitMs + (lang.extraTimeMs ?? 0);
      const command = lang.run(memoryLimitMb);
      const started = Date.now();
      const result = await exec(container, `timeout -s KILL ${(limitMs / 1000).toFixed(2)} ${command}`, input);
      const timeMs = Date.now() - started;

      let status = "OK";
      if (result.exitCode === 124 || (result.exitCode === 137 && timeMs >= limitMs * 0.95)) status = "TIME_LIMIT_EXCEEDED";
      else if (result.exitCode === 137 || result.stderr.includes("OutOfMemoryError")) status = "MEMORY_LIMIT_EXCEEDED";
      else if (result.exitCode !== 0) status = "RUNTIME_ERROR";

      // memory.peak is cumulative for the container (cgroup v2, kernel 6.5+): it includes compilation and reports the running maximum across test cases.
      const peak = await exec(container, "cat /sys/fs/cgroup/memory.peak");
      const memoryKb = peak.exitCode === 0 ? Math.round(Number(peak.stdout) / 1024) : null;
      return { ...result, status, timeMs, memoryKb };
    },

    destroy: () => container.kill().catch(() => {}),
  };
}
