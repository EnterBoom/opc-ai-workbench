import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  BackendError,
  assertWorkspaceAccess,
  backendStatus,
  createWorkspaceComment,
  createFeishuBindingCode,
  insertWorkspaceRow,
  listTeamWorkspaces,
  markWorkspaceNotificationsRead,
  readManagementWorkspaceSnapshot,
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

function scopedFetch(calls, role = "member") {
  return async (url) => {
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) return json({ id: "user-a", email: "a@example.com" });
    if (url.includes("/workspace_members?")) {
      return json(url.includes(`workspace_id=eq.${workspaceA}`) || url.includes(`workspace_id=eq.%24%7BworkspaceA%7D`)
        ? [{ role }]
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
  assert.equal(roleCan("admin", "delete_workspace"), false);
  assert.equal(roleCan("admin", "manage_members"), true);
  assert.equal(roleCan("member", "invite"), false);
  for (const role of ["owner", "admin", "member"]) {
    assert.equal(roleCan(role, "read"), true);
    assert.equal(roleCan(role, "write"), true);
  }
  const calls = [];
  const options = { env, fetchImpl: scopedFetch(calls) };
  assert.equal((await assertWorkspaceAccess("token", workspaceA, ["member"], options)).role, "member");
  await assert.rejects(
    () => assertWorkspaceAccess("token", workspaceA, ["owner", "admin"], options),
    (error) => error instanceof BackendError && error.status === 403
  );
  await assert.rejects(
    () => assertWorkspaceAccess("token", workspaceB, ["member"], options),
    (error) => error instanceof BackendError && error.status === 403
  );
  assert.equal(calls.some((url) => url.includes("/rest/v1/projects")), false);
});

test("workspace switcher rows are scoped to the authenticated user", async () => {
  const calls = [];
  await listTeamWorkspaces("token", { env, fetchImpl: scopedFetch(calls, "owner") });
  const call = calls.find((url) => url.includes("/workspace_members?"));
  assert.match(call, /user_id=eq.user-a/);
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

test("workspace snapshot removes project-scoped rows from other allowed workspaces", async () => {
  const calls = [];
  const options = {
    env,
    fetchImpl: async (url) => {
      calls.push(url);
      if (url.endsWith("/auth/v1/user")) return json({ id: "user-a", email: "a@example.com" });
      if (url.includes("/workspace_members?")) return json([{ role: "member" }]);
      if (url.includes("/rest/v1/workspaces?")) return json([{ id: workspaceA, name: "A", kind: "team" }]);
      if (url.includes("/rest/v1/projects?")) return json([{ id: "project-a", workspace_id: workspaceA }]);
      if (url.includes("/rest/v1/tasks?")) return json([{ id: "task-a", project_id: "project-a", workspace_id: workspaceA }]);
      if (url.includes("/rest/v1/project_members?")) return json([{ id: "pm-a", project_id: "project-a" }, { id: "pm-b", project_id: "project-b" }]);
      if (url.includes("/rest/v1/project_milestones?")) return json([{ id: "milestone-a", project_id: "project-a" }, { id: "milestone-b", project_id: "project-b" }]);
      if (url.includes("/rest/v1/project_risks?")) return json([{ id: "risk-a", project_id: "project-a" }, { id: "risk-b", project_id: "project-b" }]);
      if (url.includes("/rest/v1/project_decisions?")) return json([{ id: "decision-a", project_id: "project-a" }, { id: "decision-b", project_id: "project-b" }]);
      if (url.includes("/rest/v1/work_results?")) return json([{ id: "result-a", work_item_id: "task-a" }, { id: "result-b", work_item_id: "task-b" }]);
      return json([]);
    }
  };
  const snapshot = await readWorkspaceSnapshot("token-isolation", workspaceA, options);
  assert.deepEqual(snapshot.project_members.map((item) => item.id), ["pm-a"]);
  assert.deepEqual(snapshot.project_milestones.map((item) => item.id), ["milestone-a"]);
  assert.deepEqual(snapshot.project_risks.map((item) => item.id), ["risk-a"]);
  assert.deepEqual(snapshot.project_decisions.map((item) => item.id), ["decision-a"]);
  assert.deepEqual(snapshot.work_results.map((item) => item.id), ["result-a"]);
});

test("workspace snapshot cache cannot collide across JWTs with the same prefix", async () => {
  const prefix = "eyJhbGciOiJIUzI1Ni";
  const fetchImpl = async (url, options = {}) => {
    const token = options.headers?.authorization?.replace("Bearer ", "") || "";
    const user = token.endsWith("owner") ? "owner-user" : "member-user";
    if (url.endsWith("/auth/v1/user")) return json({ id: user, email: `${user}@example.com` });
    if (url.includes("/workspace_members?") && url.includes("select=role")) return json([{ role: user === "owner-user" ? "owner" : "member" }]);
    if (url.includes("/rest/v1/workspaces?")) return json([{ id: workspaceA, name: "A", kind: "team" }]);
    if (url.includes("/workspace_members?")) return json([{ user_id: user, role: user === "owner-user" ? "owner" : "member" }]);
    return json([]);
  };
  const owner = await readWorkspaceSnapshot(`${prefix}-owner`, workspaceA, { env, fetchImpl });
  const member = await readWorkspaceSnapshot(`${prefix}-member`, workspaceA, { env, fetchImpl });
  assert.equal(owner.role, "owner");
  assert.equal(member.role, "member");
  assert.equal(owner.userId, "owner-user");
  assert.equal(member.userId, "member-user");
});

function memberDirectoryFetch(role, userId) {
  const members = [
    {
      workspace_id: workspaceA,
      user_id: userId,
      role,
      department_id: "department-self",
      manager_id: "manager-self",
      position_title: "本人岗位",
      created_at: "2026-08-10T00:00:00Z",
      profiles: { email: `${userId}@example.com`, display_name: "本人" }
    },
    {
      workspace_id: workspaceA,
      user_id: "coworker-user",
      role: "admin",
      department_id: "department-coworker",
      manager_id: "manager-coworker",
      position_title: "同事岗位",
      created_at: "2026-08-10T00:00:00Z",
      profiles: { email: "coworker@example.com", display_name: "同事" }
    }
  ];
  return async (url) => {
    if (url.endsWith("/auth/v1/user")) return json({ id: userId, email: `${userId}@example.com` });
    if (url.includes("/workspace_members?")) {
      return json(new URL(url).searchParams.get("select") === "role" ? [{ role }] : members);
    }
    if (url.includes("/rest/v1/workspaces?")) return json([{ id: workspaceA, name: "A", kind: "team" }]);
    return json([]);
  };
}

test("member directory keeps full rows for owner and admin snapshots", async () => {
  for (const role of ["owner", "admin"]) {
    const snapshot = await readWorkspaceSnapshot(`directory-${role}`, workspaceA, {
      env,
      fetchImpl: memberDirectoryFetch(role, `${role}-user`)
    });
    const coworker = snapshot.workspace_members.find((member) => member.user_id === "coworker-user");
    assert.equal(coworker.role, "admin");
    assert.equal(coworker.manager_id, "manager-coworker");
    assert.equal(coworker.profiles.email, "coworker@example.com");
    assert.equal(coworker.created_at, "2026-08-10T00:00:00Z");
  }
});

test("member directory keeps self details and strips private coworker fields", async () => {
  const snapshot = await readWorkspaceSnapshot("directory-member", workspaceA, {
    env,
    fetchImpl: memberDirectoryFetch("member", "member-user")
  });
  const self = snapshot.workspace_members.find((member) => member.user_id === "member-user");
  assert.equal(self.role, "member");
  assert.equal(self.manager_id, "manager-self");
  assert.equal(self.profiles.email, "member-user@example.com");

  const coworker = snapshot.workspace_members.find((member) => member.user_id === "coworker-user");
  assert.deepEqual(coworker, {
    workspace_id: workspaceA,
    user_id: "coworker-user",
    department_id: "department-coworker",
    position_title: "同事岗位",
    profiles: { display_name: "同事" }
  });
});

test("team workspace API reads the same protected server snapshot", async () => {
  const source = await fs.readFile(path.join(process.cwd(), "app", "api", "team", "[...path]", "route.js"), "utf8");
  assert.match(source, /NextResponse\.json\(await readWorkspaceSnapshot\(accessToken\(request\), path\[1\]\)\)/);
});

test("management snapshot rejects members before reading workspace data", async () => {
  const memberCalls = [];
  await assert.rejects(
    () => readManagementWorkspaceSnapshot("token", workspaceA, { env, fetchImpl: scopedFetch(memberCalls) }),
    (error) => error instanceof BackendError && error.status === 403
  );
  assert.equal(memberCalls.some((url) => url.includes("/rest/v1/projects")), false);

  const adminCalls = [];
  const snapshot = await readManagementWorkspaceSnapshot("token", workspaceA, { env, fetchImpl: scopedFetch(adminCalls, "admin") });
  assert.equal(snapshot.role, "admin");
  assert.ok(adminCalls.some((url) => url.includes("/rest/v1/projects")));
});

test("member comments use the atomic mention RPC and notification reads stay scoped to self", async () => {
  const calls = [];
  const options = { env, fetchImpl: scopedFetch(calls) };
  await createWorkspaceComment("token", workspaceA, {
    targetType: "task",
    targetId: "33333333-3333-4333-8333-333333333333",
    body: "@成员 请看"
  }, options);
  await markWorkspaceNotificationsRead("token", workspaceA, ["44444444-4444-4444-8444-444444444444"], options);
  assert.ok(calls.some((url) => url.endsWith("/rest/v1/rpc/create_workspace_comment")));
  const notificationCall = calls.find((url) => url.includes("/rest/v1/notifications?"));
  assert.match(notificationCall, new RegExp(`workspace_id=eq.${workspaceA}`));
  assert.match(notificationCall, /user_id=eq.user-a/);
  await assert.rejects(() => createWorkspaceComment("token", workspaceA, { targetType: "workspace", targetId: workspaceA, body: "x" }, options), /评论对象无效/);
});

test("Feishu binding codes are issued only after workspace membership is checked", async () => {
  const calls = [];
  const options = { env, fetchImpl: scopedFetch(calls) };
  await createFeishuBindingCode("token", workspaceA, options);
  assert.ok(calls.some((url) => url.endsWith("/rest/v1/rpc/create_feishu_binding_code")));
  await assert.rejects(() => createFeishuBindingCode("token", workspaceB, options), /无权访问/);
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
  const collaborationSql = await fs.readFile(path.join(process.cwd(), "supabase", "migrations", "003_collaboration_actions.sql"), "utf8");
  assert.match(collaborationSql, /create_workspace_comment/);
  assert.match(collaborationSql, /security definer/);
  assert.match(collaborationSql, /on conflict \(workspace_id, dedupe_key\) do nothing/);
});
