import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { claimRunnerJob } from "../lib/backend/runner.mjs";
import {
  executeRunnerJob,
  resolveKnowledgeRefs,
  runnerChildEnvironment,
  validateRunnerJob,
  validateRunnerResult
} from "../lib/runner.mjs";

const workspaceId = "22222222-2222-4222-8222-222222222222";
const knowledgeRef = "kbref:AbCdEfGhIjKlMnOpQrStUv";

function job(overrides = {}) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    workspaceId,
    runId: "33333333-3333-4333-8333-333333333333",
    idempotencyKey: "request:12345678",
    attempt: 1,
    leaseToken: "a".repeat(64),
    payload: {
      version: 1,
      workspaceId,
      action: "task_artifact",
      project: { id: "44444444-4444-4444-8444-444444444444", name: "项目", goal: "交付结果" },
      task: { id: "55555555-5555-4555-8555-555555555555", title: "形成候选方案", summary: "只形成候选，不改任务" },
      knowledgeRefs: [knowledgeRef]
    },
    ...overrides
  };
}

test("Runner rejects invalid Workspace and non-opaque knowledge references", () => {
  assert.throws(() => validateRunnerJob(job({ workspaceId: "../other" })), /Workspace ID 无效/);
  assert.throws(() => validateRunnerJob(job({ payload: { ...job().payload, workspaceId: "66666666-6666-4666-8666-666666666666" } })), /Workspace 越界/);
  assert.throws(() => validateRunnerJob(job({ payload: { ...job().payload, knowledgeRefs: ["/Users/private/note.md"] } })), /知识引用无效/);
});

test("local knowledge resolver rejects traversal and symlink escapes", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "opc-runner-test-"));
  const root = path.join(temp, "knowledge");
  const outside = path.join(temp, "outside.md");
  const mapPath = path.join(temp, "map.json");
  await fs.mkdir(root);
  await fs.writeFile(path.join(root, "allowed.md"), "仅本机可读", "utf8");
  await fs.writeFile(outside, "越界", "utf8");
  try {
    await fs.writeFile(mapPath, JSON.stringify({ [knowledgeRef]: "allowed.md" }), "utf8");
    assert.equal((await resolveKnowledgeRefs([knowledgeRef], { knowledgeRoot: root, knowledgeMapPath: mapPath }))[0].content, "仅本机可读");

    await fs.writeFile(mapPath, JSON.stringify({ [knowledgeRef]: "../outside.md" }), "utf8");
    await assert.rejects(() => resolveKnowledgeRefs([knowledgeRef], { knowledgeRoot: root, knowledgeMapPath: mapPath }), /越出授权目录/);

    await fs.symlink(outside, path.join(root, "linked.md"));
    await fs.writeFile(mapPath, JSON.stringify({ [knowledgeRef]: "linked.md" }), "utf8");
    await assert.rejects(() => resolveKnowledgeRefs([knowledgeRef], { knowledgeRoot: root, knowledgeMapPath: mapPath }), /通过链接越出授权目录/);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("Runner gives Codex minimal context and returns only opaque citations", async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "opc-runner-context-"));
  const root = path.join(temp, "knowledge");
  const mapPath = path.join(temp, "map.json");
  await fs.mkdir(root);
  await fs.writeFile(path.join(root, "allowed.md"), "私人上下文", "utf8");
  await fs.writeFile(mapPath, JSON.stringify({ [knowledgeRef]: "allowed.md" }), "utf8");
  try {
    const result = await executeRunnerJob(job(), {
      knowledgeRoot: root,
      knowledgeMapPath: mapPath,
      codex: async ({ tempRoot }) => {
        const input = await fs.readFile(path.join(tempRoot, "input", "task.json"), "utf8");
        assert.doesNotMatch(input, new RegExp(temp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
        assert.match(input, new RegExp(knowledgeRef));
        assert.equal(await fs.readFile(path.join(tempRoot, "context", "01.md"), "utf8"), "私人上下文");
        return {
          summary: "形成候选",
          artifact: "# 候选产物",
          citations: [knowledgeRef],
          knowledgeGap: false,
          message: "等待人工采用",
          suggestedTaskStatus: "done"
        };
      }
    });
    assert.deepEqual(result.citations, [knowledgeRef]);
    assert.equal(result.suggestedTaskStatus, "done", "status remains a suggestion, not a task mutation");
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test("Runner result rejects unauthorized citations and mutation fields", () => {
  const base = { summary: "候选", artifact: "正文", citations: [], knowledgeGap: true, message: "", suggestedTaskStatus: "review" };
  assert.throws(() => validateRunnerResult({ ...base, citations: ["kbref:notallowed"] }, new Set()), /未授权知识/);
  assert.throws(() => validateRunnerResult({ ...base, taskStatus: "done" }, new Set()), /未授权字段/);
  assert.throws(() => validateRunnerResult({ ...base, artifact: "读取 /Users/example/private.md" }, new Set()), /本机路径/);
  assert.throws(() => validateRunnerResult({ ...base, artifact: "读取 C:\\private\\note.md" }, new Set()), /本机路径/);
});

test("Runner token stays in the RPC body and is not used as Supabase authorization", async () => {
  const calls = [];
  const env = { OPC_DATA_BACKEND: "supabase", NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key" };
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(null), { status: 200, headers: { "content-type": "application/json" } });
  };
  await claimRunnerJob("b".repeat(64), 120, { env, fetchImpl });
  assert.equal(calls[0].init.headers.authorization, "Bearer anon-key");
  assert.equal(JSON.parse(calls[0].init.body).p_token, "b".repeat(64));
  assert.doesNotMatch(calls[0].url, /bbbbbbbb/);
});

test("Codex child process does not inherit Runner or Supabase credentials", () => {
  const childEnv = runnerChildEnvironment({
    PATH: "/usr/bin",
    HOME: "/tmp/test-home",
    OPC_RUNNER_TOKEN: "secret-runner-token",
    SUPABASE_SERVICE_ROLE_KEY: "secret-service-key",
    OPENAI_API_KEY: "secret-api-key"
  });
  assert.deepEqual(childEnv, { PATH: "/usr/bin", HOME: "/tmp/test-home" });
});

test("Runner SQL owns competition, lease timeout, retry, idempotency, and audit", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "005_runner_security.sql"), "utf8");
  assert.match(sql, /for update skip locked limit 1/i, "claim competition must use an atomic row lock");
  assert.match(sql, /status = 'leased' and lease_until <= now\(\)/i, "expired leases must be swept");
  assert.match(sql, /attempts < job_row\.max_attempts[\s\S]*status = 'queued'/i, "failed attempts must retry before terminal failure");
  assert.match(sql, /job_row\.last_completion_key = p_completion_key[\s\S]*return job_row\.last_completion_response/i, "duplicate callbacks must return the stored response");
  assert.match(sql, /pg_advisory_xact_lock[\s\S]*idempotency_key = p_idempotency_key/i, "duplicate enqueue must serialize by idempotency key");
  assert.match(sql, /digest\(raw_token, 'sha256'\)/i, "raw registration tokens must not be stored");
  assert.match(sql, /drop policy if exists runners_manage[\s\S]*runners_admin_read/i, "runner tokens must only change through audited RPCs");
  assert.match(sql, /runner_job_events/i, "lifecycle changes must be auditable");
  assert.match(sql, /if tg_table_name = 'projects' then[\s\S]*elsif tg_table_name = 'tasks' then/i, "table-specific trigger fields must be isolated");

  const completion = sql.slice(sql.indexOf("create or replace function public.complete_runner_job"), sql.indexOf("create or replace function public.accept_assistant_run"));
  assert.doesNotMatch(completion, /update public\.(tasks|task_checklist|knowledge_items)/i, "Runner callback cannot mutate tasks or knowledge");
  assert.match(completion, /update public\.assistant_runs set status = 'proposed'/i, "candidate completion must reuse the assistant run");
  assert.doesNotMatch(completion, /insert into public\.assistant_runs/i, "duplicate callback cannot create another candidate run");
});
