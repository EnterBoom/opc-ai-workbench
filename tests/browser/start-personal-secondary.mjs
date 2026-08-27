import { spawn } from "node:child_process";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const port = process.argv[2] || "3315";
const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const sourceRoot = path.join(repositoryRoot, "tests/visual/fixtures/personal");
const fixtureRoot = path.join(repositoryRoot, "output/playwright/personal-secondary-fixture");

function workspaceDateKey(reference = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(reference);
}

await mkdir(path.dirname(fixtureRoot), { recursive: true });
await cp(sourceRoot, fixtureRoot, { recursive: true, force: true });

const workspacePath = path.join(fixtureRoot, "workspace.json");
const state = JSON.parse(await readFile(workspacePath, "utf8"));
const today = workspaceDateKey();
const timestamp = `${today}T04:00:00.000Z`;
const doneTask = state.tasks.find((task) => task.id === "personal-task-done");
doneTask.completedAt = timestamp;

state.runs = [
  {
    id: "personal-run-proposed",
    taskId: "personal-task-waiting",
    status: "proposed",
    summary: "候选视觉验收说明已生成，等待人工确认。",
    artifact: "# 候选验收说明\n\n保持现有产品行为与视觉，不修改真实工作状态。",
    inputRefs: ["tests/browser/fixtures/personal-secondary/source-a.md"],
    knowledgeGap: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: "personal-run-accepted",
    taskId: "personal-task-baseline",
    status: "accepted",
    summary: "候选产物已由人工采用并进入复核。",
    artifact: "# 已采用验收说明\n\n该产物经过显式人工采用。",
    artifactPath: "artifacts/personal-run-accepted.md",
    inputRefs: ["tests/browser/fixtures/personal-secondary/source-b.md"],
    knowledgeGap: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: "personal-run-failed",
    taskId: "personal-task-responsive",
    status: "failed",
    summary: "执行未完成。",
    error: "测试夹具：执行失败，真实任务状态没有变化。",
    inputRefs: [],
    knowledgeGap: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: "personal-run-running",
    taskId: "personal-task-responsive",
    status: "running",
    summary: "正在生成候选产物，尚未取得正式结果语义。",
    inputRefs: [],
    knowledgeGap: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  },
];

state.workResults = [{
  id: "personal-secondary-result",
  workItemId: "personal-task-baseline",
  submittedBy: "visual-owner",
  summary: "完成 Personal secondary V5 验收证据整理。",
  nextAction: "复核 Content、Runs 与 Review 三档表现",
  submittedAt: timestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
}];
state.workEvents = [
  {
    id: "personal-secondary-event-started",
    workspaceId: state.workspace.id,
    workItemId: "personal-task-baseline",
    actorId: "visual-owner",
    eventType: "status_changed",
    fromState: "planned",
    toState: "in_progress",
    payload: {},
    createdAt: timestamp,
  },
  {
    id: "personal-secondary-event-blocked",
    workspaceId: state.workspace.id,
    workItemId: "personal-task-waiting",
    actorId: "visual-owner",
    eventType: "blocker_added",
    fromState: "",
    toState: "",
    payload: { title: "等待候选产物复核" },
    createdAt: timestamp,
  },
];

await writeFile(workspacePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");

const child = spawn("npm", ["run", "start", "--", "-H", "127.0.0.1", "-p", String(port)], {
  cwd: repositoryRoot,
  stdio: "inherit",
  env: {
    ...process.env,
    OPC_DATA_BACKEND: "json",
    OPC_PROJECT_ROOT: fixtureRoot,
    OPC_DATA_DIR: fixtureRoot,
    OPC_KNOWLEDGE_ROOT: path.join(sourceRoot, "knowledge-base"),
  },
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
