import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { isOpaqueKnowledgeRef } from "./backend/runner.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/i;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9][A-Za-z0-9:_-]{7,127}$/;
const ALLOWED_RESULT_KEYS = new Set(["summary", "artifact", "citations", "knowledgeGap", "message", "suggestedTaskStatus"]);
const LOCAL_PATH = /\/Users\/|\/home\/|\/Volumes\/|file:\/\/|[A-Za-z]:[\\/]/;
const CODEX_CONFIG_OVERRIDES = [
  "mcp_servers.linear.enabled=false",
  "mcp_servers.notion.enabled=false",
  "mcp_servers.figma.enabled=false",
  "mcp_servers.playwright.enabled=false",
  "mcp_servers.node_repl.enabled=false",
  "mcp_servers.computer-use.enabled=false",
  "sandbox_workspace_write.network_access=false",
  "features.memories=false"
];

function text(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function runnerChildEnvironment(env = process.env) {
  return Object.fromEntries(
    ["PATH", "HOME", "CODEX_HOME", "TMPDIR", "LANG", "LC_ALL", "TERM", "SSL_CERT_FILE", "SSL_CERT_DIR"]
      .filter((key) => env[key])
      .map((key) => [key, env[key]])
  );
}

export function validateRunnerJob(job) {
  assert(job && typeof job === "object", "Runner job 格式无效");
  assert(UUID.test(String(job.id || "")), "Runner job ID 无效");
  assert(UUID.test(String(job.workspaceId || "")), "Workspace ID 无效");
  assert(UUID.test(String(job.runId || "")), "Run ID 无效");
  assert(TOKEN.test(String(job.leaseToken || "")), "租约 token 无效");
  assert(Number.isInteger(job.attempt) && job.attempt > 0, "Runner 尝试次数无效");
  assert(IDEMPOTENCY_KEY.test(String(job.idempotencyKey || "")), "Runner 幂等键无效");
  const payload = job.payload;
  assert(payload && typeof payload === "object" && !Array.isArray(payload), "Runner payload 无效");
  assert(payload.version === 1, "Runner payload 版本不受支持");
  assert(payload.workspaceId === job.workspaceId, "Runner payload Workspace 越界");
  assert(["task_artifact", "content_draft"].includes(payload.action), "Runner 动作无效");
  assert(UUID.test(String(payload.project?.id || "")), "Runner 项目无效");
  assert(UUID.test(String(payload.task?.id || "")), "Runner 任务无效");
  assert(text(payload.task?.title, 181).length > 0, "Runner 任务标题为空");
  const refs = payload.knowledgeRefs;
  assert(Array.isArray(refs) && refs.length <= 10 && refs.every(isOpaqueKnowledgeRef), "Runner 知识引用无效");
  assert(new Set(refs).size === refs.length, "Runner 知识引用重复");
  return job;
}

function within(root, candidate) {
  return candidate === root || candidate.startsWith(`${root}${path.sep}`);
}

export async function resolveKnowledgeRefs(refs, { knowledgeRoot, knowledgeMapPath } = {}) {
  if (!refs.length) return [];
  assert(path.isAbsolute(String(knowledgeRoot || "")), "OPC_RUNNER_KNOWLEDGE_ROOT 必须是绝对路径");
  assert(path.isAbsolute(String(knowledgeMapPath || "")), "OPC_RUNNER_KNOWLEDGE_MAP 必须是绝对路径");
  const root = await fs.realpath(knowledgeRoot);
  const map = JSON.parse(await fs.readFile(knowledgeMapPath, "utf8"));
  assert(map && typeof map === "object" && !Array.isArray(map), "知识引用映射无效");
  const resolved = [];
  for (const ref of refs) {
    assert(isOpaqueKnowledgeRef(ref), `知识引用无效：${ref}`);
    const relative = map[ref];
    assert(typeof relative === "string" && relative.length > 0, `知识引用未在本机授权：${ref}`);
    assert(!path.isAbsolute(relative), `知识引用不能映射绝对路径：${ref}`);
    const lexical = path.resolve(root, relative);
    assert(within(root, lexical), `知识引用越出授权目录：${ref}`);
    const real = await fs.realpath(lexical);
    assert(within(root, real), `知识引用通过链接越出授权目录：${ref}`);
    const stat = await fs.stat(real);
    assert(stat.isFile() && stat.size <= 65536, `知识引用必须是 64KB 内的文件：${ref}`);
    resolved.push({ ref, content: (await fs.readFile(real, "utf8")).slice(0, 65536) });
  }
  return resolved;
}

export function validateRunnerResult(result, allowedRefs) {
  assert(result && typeof result === "object" && !Array.isArray(result), "Codex 返回格式无效");
  assert(Object.keys(result).every((key) => ALLOWED_RESULT_KEYS.has(key)), "Codex 返回了未授权字段");
  const summary = text(result.summary, 3000);
  const artifact = text(result.artifact, 100000);
  assert(summary && artifact, "Codex 未返回有效候选产物");
  assert(!LOCAL_PATH.test(`${summary}\n${artifact}\n${result.message || ""}`), "Codex 返回包含本机路径");
  const citations = Array.isArray(result.citations) ? result.citations : [];
  assert(citations.every((ref) => allowedRefs.has(ref)), "Codex 引用了未授权知识");
  return {
    summary,
    artifact,
    citations: [...new Set(citations)],
    knowledgeGap: Boolean(result.knowledgeGap) || citations.length === 0,
    message: text(result.message, 3000),
    suggestedTaskStatus: ["in_progress", "review", "done"].includes(result.suggestedTaskStatus)
      ? result.suggestedTaskStatus
      : "review"
  };
}

function resultSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    properties: {
      summary: { type: "string" },
      artifact: { type: "string" },
      citations: { type: "array", items: { type: "string" } },
      knowledgeGap: { type: "boolean" },
      message: { type: "string" },
      suggestedTaskStatus: { type: "string", enum: ["in_progress", "review", "done"] }
    },
    required: ["summary", "artifact", "citations", "knowledgeGap", "message", "suggestedTaskStatus"],
    additionalProperties: false
  };
}

function runProcess(command, args, { cwd, input, timeout }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env: runnerChildEnvironment(), stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timedOut = false;
    let killTimer;
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(killTimer);
      callback(value);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      killTimer = setTimeout(() => child.kill("SIGKILL"), 5000);
    }, timeout);
    child.stdout.on("data", (chunk) => { stdout = `${stdout}${chunk}`.slice(-12000); });
    child.stderr.on("data", (chunk) => { stderr = `${stderr}${chunk}`.slice(-12000); });
    child.on("error", (error) => finish(reject, error));
    child.on("close", (code) => timedOut
      ? finish(reject, new Error("Codex 执行超时"))
      : code === 0
      ? finish(resolve, { stdout, stderr })
      : finish(reject, new Error(stderr || stdout || `Codex 退出码 ${code}`)));
    child.stdin.end(input);
  });
}

async function runCodex({ tempRoot, schemaPath, resultPath, prompt, codexBin, timeout }) {
  const args = [
    "exec", "-C", tempRoot, "-s", "workspace-write", "--ephemeral", "--skip-git-repo-check",
    "--color", "never", "--output-schema", schemaPath
  ];
  for (const override of CODEX_CONFIG_OVERRIDES) args.push("-c", override);
  args.push("--output-last-message", resultPath, "-");
  await runProcess(codexBin, args, { cwd: tempRoot, input: prompt, timeout });
  return JSON.parse(await fs.readFile(resultPath, "utf8"));
}

export async function executeRunnerJob(job, options = {}) {
  validateRunnerJob(job);
  const refs = await resolveKnowledgeRefs(job.payload.knowledgeRefs, options);
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "opc-runner-"));
  try {
    await fs.mkdir(path.join(tempRoot, "input"));
    await fs.mkdir(path.join(tempRoot, "context"));
    const context = [];
    for (const [index, item] of refs.entries()) {
      const file = path.join("context", `${String(index + 1).padStart(2, "0")}.md`);
      await fs.writeFile(path.join(tempRoot, file), item.content, "utf8");
      context.push({ ref: item.ref, file });
    }
    await fs.writeFile(path.join(tempRoot, "input", "task.json"), JSON.stringify({
      action: job.payload.action,
      project: job.payload.project,
      task: job.payload.task,
      context
    }, null, 2), "utf8");
    const schemaPath = path.join(tempRoot, "result.schema.json");
    const resultPath = path.join(tempRoot, "result.json");
    await fs.writeFile(schemaPath, JSON.stringify(resultSchema(), null, 2), "utf8");
    const prompt = [
      "只读取 input/task.json 与 context/，生成一份可人工审阅的 Markdown 候选产物。",
      "引用只能返回 task.json context 中的 ref，不得输出本机路径。资料不足时 knowledgeGap=true。",
      "不得修改任务、完成项、项目状态或知识库；suggestedTaskStatus 只是建议。",
      "不要访问临时目录之外的文件，不要调用网络或 MCP，只按 schema 返回。"
    ].join("\n");
    const result = options.codex
      ? await options.codex({ tempRoot, prompt })
      : await runCodex({
          tempRoot,
          schemaPath,
          resultPath,
          prompt,
          codexBin: options.codexBin || process.env.OPC_CODEX_BIN || "/Applications/ChatGPT.app/Contents/Resources/codex",
          timeout: Number(options.timeout || process.env.OPC_RUNNER_CODEX_TIMEOUT_MS || 600000)
        });
    return validateRunnerResult(result, new Set(refs.map((item) => item.ref)));
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
}
