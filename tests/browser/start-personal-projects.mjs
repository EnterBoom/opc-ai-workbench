import { spawn } from "node:child_process";
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const port = process.argv[2] || "3312";
const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const sourceRoot = path.join(repositoryRoot, "tests/visual/fixtures/personal-projects");
const personalRoot = path.join(repositoryRoot, "tests/visual/fixtures/personal");
const fixtureRoot = path.join(repositoryRoot, "output/playwright/personal-projects-fixture");

await rm(fixtureRoot, { recursive: true, force: true });
await mkdir(path.dirname(fixtureRoot), { recursive: true });
await cp(sourceRoot, fixtureRoot, { recursive: true });

const child = spawn("npm", ["run", "start", "--", "-H", "127.0.0.1", "-p", String(port)], {
  cwd: repositoryRoot,
  stdio: "inherit",
  env: {
    ...process.env,
    OPC_DATA_BACKEND: "json",
    OPC_PROJECT_ROOT: fixtureRoot,
    OPC_DATA_DIR: fixtureRoot,
    OPC_KNOWLEDGE_ROOT: path.join(personalRoot, "knowledge-base"),
  },
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
