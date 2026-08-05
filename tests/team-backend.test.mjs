import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  BackendError,
  assertWorkspaceAccess,
  backendStatus,
  insertWorkspaceRow,
  readWorkspaceSnapshot,
  roleCan
} from "../lib/backend/supabase.mjs";
import { buildMigrationRows, inspectMigrationState, redactLocalPaths, stableUuid } from "../lib/backend/migration.mjs";

const env = {
  OPC_DATA_BACKEND: "supabase",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-test-key"
};
const workspaceA = "11111111-1111-4111-8111-111111111111";
const workspaceB = "22222222-2222-4222-8222-222222222222";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function scopedFetch(calls) {
  return async (url) => {
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) return json({ id: "user-a", email: "a@example.com" });
    if (url.includes("/workspace_members?")) {
      return json(url.includes(`workspace_id=eq.${workspaceA}`) || url.includes(`workspace_id=eq.%24%7BworkspaceA%7D`)
        ? [{ role: "member" }]
        : []);
    }
    return json([]);
  };
}

test("Supabase stays explicitly disabled until mode and public credentials are configured", () => {
  assert.deepEqual(backendStatus({ OPC_DATA_BACKEND: "json" }).mode, "json");
  assert.match(backendStatus({ OPC_DATA_BACKEND: "json" }).message, /未启用/);
  const missing = backendStatus({ OPC_DATA_BACKEND: "supabase" });
  assert.equal(missing.enabled, false);
  assert.deepEqual(missing.missing, ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]);
  assert.equal(backendStatus(env).enabled, true);
  assert.equal(backendStatus({ OPC_DATA_BACKEND: "supabsae" }).mode, "invalid");
});

test("role matrix and server checks reject cross-workspace access before data reads", async () => {
  assert.equal(roleCan("owner", "delete_workspace"), true);
  assert.equal(roleCan("admin", "manage_members"), true);
  assert.equal(roleCan("member", "invite"), false);
  const calls = [];
  const options = { env, fetchImpl: scopedFetch(calls) };
  assert.equal((await assertWorkspaceAccess("token", workspaceA, ["member"], options)).role, "member");
  await assert.rejects(
    () => assertWorkspaceAccess("token", workspaceB, ["member"], options),
    (error) => error instanceof BackendError && error.status === 403
  );
  assert.equal(calls.some((url) => url.includes("/rest/v1/projects")), false);
});

test("workspace snapshot is always filtered and adapter rejects mismatched writes", async () => {
  const calls = [];
  const options = { env, fetchImpl: scopedFetch(calls) };
  const snapshot = await readWorkspaceSnapshot("token", workspaceA, options);
  assert.equal(snapshot.role, "member");
  const dataCalls = calls.filter((url) => /\/rest\/v1\/(projects|tasks|comments|knowledge_items)\?/.test(url));
  assert.ok(dataCalls.length >= 4);
  assert.ok(dataCalls.every((url) => url.includes(`workspace_id=eq.${workspaceA}`)));
  await assert.rejects(
    () => insertWorkspaceRow("token", "tasks", workspaceA, { workspace_id: workspaceB }, options),
    /拒绝跨 Workspace/
  );
});

test("migration IDs are stable and private fields or local paths are not uploaded", () => {
  assert.equal(stableUuid("workspace", "local"), stableUuid("workspace", "local"));
  const localPath = ["", "Users", "example", "private", "file.md"].join("/");
  assert.equal(redactLocalPaths(`见 ${localPath}`), "见 [已过滤本机路径]");
  const state = {
    workspace: { id: "local", name: "个人" },
    projects: [{ id: "p1", name: "项目", goal: `读取 ${["", "Users", "example", "private", "a.md"].join("/")}`, status: "active" }],
    tasks: [{ id: "t1", projectId: "p1", title: "任务", summary: "不带路径", metrics: [], checklist: [] }],
    runs: [{ artifact: "private" }], comments: [{ body: "private" }], notifications: [{ body: "private" }]
  };
  const report = inspectMigrationState(state, "local", "personal");
  assert.equal(report.absolutePathsFoundAndFiltered, 1);
  assert.equal(report.runsExcluded, 1);
  const rows = buildMigrationRows(state, "local", "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  assert.match(rows.projects[0].goal, /已过滤本机路径/);
  assert.equal("comments" in rows, false);
  assert.equal("knowledge_items" in rows, false);
  assert.equal(inspectMigrationState(state, "demo", "demo").eligible, false);
});

test("RLS migration contains owner protection, scoped references, and private knowledge ownership", async () => {
  const sql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "002_team_backend.sql"), "utf8");
  assert.match(sql, /role <> 'owner'.*owner protected/s);
  assert.match(sql, /comment target must belong to workspace/);
  assert.match(sql, /workspace owner transfer is not supported/);
  assert.match(sql, /run task must belong to workspace/);
  assert.match(sql, /visibility = 'team' or owner_id = auth\.uid\(\)/);
  assert.match(sql, /knowledge_team_requires_confirmation/);
  assert.match(sql, /invitation email does not match current user/);
  assert.match(sql, /personal workspace cannot invite members/);
  assert.match(sql, /foreign key \(workspace_id, task_id\)/);
});
