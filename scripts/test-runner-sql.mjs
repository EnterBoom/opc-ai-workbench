import { spawnSync } from "node:child_process";

const database = `opc_runner_test_${process.pid}_${Date.now()}`;
let created = false;

function run(command, args) {
  const result = spawnSync(command, args, { cwd: process.cwd(), encoding: "utf8", stdio: "pipe", timeout: 120000 });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || `${command} failed`);
  return result.stdout;
}

try {
  run("createdb", [database]);
  created = true;
  process.stdout.write(run("psql", ["-v", "ON_ERROR_STOP=1", "-d", database, "-f", "tests/runner-lifecycle.sql"]));
} finally {
  if (created) spawnSync("dropdb", ["--if-exists", database], { cwd: process.cwd(), stdio: "ignore", timeout: 30000 });
}
