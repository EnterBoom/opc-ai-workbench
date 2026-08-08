import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  BackendError,
  changePasswordWithServiceRole,
  getAuthenticatedUser,
  provisionWorkspaceMember,
  removeWorkspaceMember,
  serviceRoleStatus
} from "../lib/backend/supabase.mjs";

const workspaceId = "11111111-1111-4111-8111-111111111111";
const callerId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const env = {
  OPC_DATA_BACKEND: "supabase",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-key"
};

function json(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function fakeCloud(failAt = "") {
  const state = {
    auth: new Map([[callerId, { id: callerId, email: "owner@example.com", app_metadata: {}, user_metadata: { display_name: "Owner" } }]]),
    profiles: new Map([[callerId, { id: callerId, email: "owner@example.com", display_name: "Owner" }]]),
    workspaces: new Map([[workspaceId, { id: workspaceId, owner_id: callerId, kind: "team", name: "Team" }]]),
    memberships: new Map([[`${workspaceId}:${callerId}`, { workspace_id: workspaceId, user_id: callerId, role: "owner", department_id: null, manager_id: null, position_title: "" }]])
  };
  let sequence = 0;
  const queryValue = (url, name) => {
    const value = new URL(url).searchParams.get(name) || "";
    return value.startsWith("eq.") ? value.slice(3) : value;
  };
  const rows = (table, url) => {
    let values = [...state[table].values()];
    for (const key of ["id", "email", "owner_id", "kind", "workspace_id", "user_id"]) {
      const expected = queryValue(url, key);
      if (expected) values = values.filter((row) => String(row[key]) === expected);
    }
    const select = new URL(url).searchParams.get("select") || "*";
    if (select === "role") return values.map(({ role }) => ({ role }));
    if (select === "id") return values.map(({ id }) => ({ id }));
    if (select === "user_id") return values.map(({ user_id }) => ({ user_id }));
    return values;
  };
  const removeRows = (table, url) => {
    for (const [key, row] of state[table]) {
      const match = ["id", "email", "owner_id", "kind", "workspace_id", "user_id"].every((field) => {
        const expected = queryValue(url, field);
        return !expected || String(row[field]) === expected;
      });
      if (match) {
        state[table].delete(key);
        if (table === "workspaces") {
          for (const [memberKey, member] of state.memberships) if (member.workspace_id === row.id) state.memberships.delete(memberKey);
        }
      }
    }
  };
  const fetchImpl = async (url, options = {}) => {
    const method = options.method || "GET";
    const pathname = new URL(url).pathname;
    const body = options.body ? JSON.parse(options.body) : {};
    if (pathname === "/auth/v1/user") return json(state.auth.get(callerId));
    if (pathname === "/auth/v1/admin/users" && method === "POST") {
      if (failAt === "auth") return json({ message: "auth failed" }, 500);
      const id = `bbbbbbbb-bbbb-4bbb-8bbb-${String(++sequence).padStart(12, "0")}`;
      const auth = { id, email: body.email, app_metadata: body.app_metadata, user_metadata: body.user_metadata };
      state.auth.set(id, auth);
      if (failAt !== "personal") {
        state.profiles.set(id, { id, email: body.email, display_name: body.user_metadata.display_name });
        const personalId = `cccccccc-cccc-4ccc-8ccc-${String(sequence).padStart(12, "0")}`;
        state.workspaces.set(personalId, { id: personalId, owner_id: id, kind: "personal", name: "Personal" });
        state.memberships.set(`${personalId}:${id}`, { workspace_id: personalId, user_id: id, role: "owner", department_id: null, manager_id: null, position_title: "" });
      }
      return json(auth);
    }
    if (pathname.startsWith("/auth/v1/admin/users/")) {
      const id = pathname.split("/").at(-1);
      if (method === "GET") return state.auth.has(id) ? json(state.auth.get(id)) : json({ message: "not found" }, 404);
      if (method === "PUT") {
        if (failAt === "finalize") return json({ message: "finalize failed" }, 500);
        const current = state.auth.get(id);
        state.auth.set(id, { ...current, ...body, app_metadata: body.app_metadata || current.app_metadata });
        return json(state.auth.get(id));
      }
      if (method === "DELETE") {
        state.auth.delete(id);
        state.profiles.delete(id);
        return json(null, 204);
      }
    }
    if (pathname.startsWith("/rest/v1/profiles")) return json(rows("profiles", url));
    if (pathname.startsWith("/rest/v1/workspaces")) {
      if (method === "DELETE") { removeRows("workspaces", url); return json(null, 204); }
      return json(rows("workspaces", url));
    }
    if (pathname === "/rest/v1/workspace_members") {
      if (method === "POST") {
        if (failAt === "membership") return json({ message: "membership failed" }, 500);
        const row = { ...body, department_id: null, manager_id: null, position_title: "" };
        state.memberships.set(`${row.workspace_id}:${row.user_id}`, row);
        return json([row]);
      }
    }
    if (pathname.startsWith("/rest/v1/workspace_members")) {
      if (method === "DELETE") { removeRows("memberships", url); return json(null, 204); }
      return json(rows("memberships", url));
    }
    if (pathname === "/rest/v1/rpc/update_workspace_member_org") {
      if (failAt === "org") return json({ message: "org failed" }, 500);
      const key = `${body.target_workspace}:${body.target_user}`;
      const member = state.memberships.get(key);
      if (!member) return json({ message: "member not found" }, 400);
      Object.assign(member, { department_id: body.target_department, manager_id: body.target_manager, position_title: body.target_position_title });
      return json(null);
    }
    if (pathname === "/rest/v1/rpc/remove_workspace_member") {
      state.memberships.delete(`${body.target_workspace}:${body.target_user}`);
      return json(null);
    }
    return json([]);
  };
  return { state, fetchImpl };
}

const memberInput = {
  email: "new@example.com",
  displayName: "New Member",
  role: "member",
  positionTitle: "运营"
};

test("V2.2.2 auth gate trusts app_metadata only", async () => {
  const blocked = async () => json({ id: callerId, app_metadata: { must_change_password: true }, user_metadata: { must_change_password: false } });
  await assert.rejects(
    () => getAuthenticatedUser("token", { env, fetchImpl: blocked }),
    (error) => error instanceof BackendError && error.code === "PASSWORD_CHANGE_REQUIRED" && error.status === 428
  );
  const allowed = await getAuthenticatedUser("token", { env, fetchImpl: async () => json({ id: callerId, app_metadata: {}, user_metadata: { must_change_password: true } }) });
  assert.equal(allowed.id, callerId);
});

test("V2.2.2 provisioning completes Auth, personal scope, membership and org", async () => {
  const cloud = fakeCloud();
  const result = await provisionWorkspaceMember("token", workspaceId, memberInput, { env, fetchImpl: cloud.fetchImpl });
  assert.equal(result.mode, "created");
  assert.ok(result.temporaryPassword.length >= 8);
  const created = [...cloud.state.auth.values()].find((user) => user.email === memberInput.email);
  assert.equal(created.app_metadata.must_change_password, true);
  assert.equal(created.app_metadata.opc_provisioning.state, "complete");
  assert.equal(created.user_metadata.display_name, memberInput.displayName);
  const membership = cloud.state.memberships.get(`${workspaceId}:${created.id}`);
  assert.equal(membership.position_title, "运营");
});

for (const failAt of ["auth", "personal", "membership", "org", "finalize"]) {
  test(`V2.2.2 provisioning compensates failure at ${failAt}`, async () => {
    const cloud = fakeCloud(failAt);
    await assert.rejects(() => provisionWorkspaceMember("token", workspaceId, memberInput, { env, fetchImpl: cloud.fetchImpl }));
    assert.equal([...cloud.state.auth.values()].filter((user) => user.id !== callerId).length, 0);
    assert.equal([...cloud.state.profiles.values()].filter((profile) => profile.id !== callerId).length, 0);
    assert.equal([...cloud.state.workspaces.values()].filter((workspace) => workspace.id !== workspaceId).length, 0);
    assert.equal([...cloud.state.memberships.values()].filter((member) => member.user_id !== callerId).length, 0);
  });
}

test("V2.2.2 existing account attach preserves auth and is idempotent", async () => {
  const cloud = fakeCloud();
  const id = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  cloud.state.auth.set(id, { id, email: memberInput.email, app_metadata: { stable: true }, user_metadata: { display_name: "Existing" } });
  cloud.state.profiles.set(id, { id, email: memberInput.email, display_name: "Existing" });
  const personalId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  cloud.state.workspaces.set(personalId, { id: personalId, owner_id: id, kind: "personal", name: "Existing personal" });
  cloud.state.memberships.set(`${personalId}:${id}`, { workspace_id: personalId, user_id: id, role: "owner" });
  const first = await provisionWorkspaceMember("token", workspaceId, memberInput, { env, fetchImpl: cloud.fetchImpl });
  const second = await provisionWorkspaceMember("token", workspaceId, { ...memberInput, role: "admin" }, { env, fetchImpl: cloud.fetchImpl });
  assert.equal(first.mode, "attached");
  assert.equal(second.mode, "already_member");
  assert.deepEqual(cloud.state.auth.get(id).app_metadata, { stable: true });
  assert.equal(cloud.state.memberships.get(`${personalId}:${id}`).role, "owner");
  assert.equal(cloud.state.memberships.get(`${workspaceId}:${id}`).role, "member");
});

test("V2.2.2 password change clears app_metadata and team removal preserves the account", async () => {
  const cloud = fakeCloud();
  cloud.state.auth.get(callerId).app_metadata = { must_change_password: true, stable: true };
  await changePasswordWithServiceRole("token", "new-password-123", { env, fetchImpl: cloud.fetchImpl });
  assert.deepEqual(cloud.state.auth.get(callerId).app_metadata, { must_change_password: false, stable: true });

  const memberId = "ffffffff-ffff-4fff-8fff-ffffffffffff";
  const personalId = "99999999-9999-4999-8999-999999999999";
  cloud.state.auth.set(memberId, { id: memberId, email: "member@example.com", app_metadata: {} });
  cloud.state.profiles.set(memberId, { id: memberId, email: "member@example.com" });
  cloud.state.workspaces.set(personalId, { id: personalId, owner_id: memberId, kind: "personal" });
  cloud.state.memberships.set(`${personalId}:${memberId}`, { workspace_id: personalId, user_id: memberId, role: "owner" });
  cloud.state.memberships.set(`${workspaceId}:${memberId}`, { workspace_id: workspaceId, user_id: memberId, role: "member" });
  await removeWorkspaceMember("token", workspaceId, memberId, { env, fetchImpl: cloud.fetchImpl });
  assert.equal(cloud.state.memberships.has(`${workspaceId}:${memberId}`), false);
  assert.equal(cloud.state.memberships.has(`${personalId}:${memberId}`), true);
  assert.equal(cloud.state.auth.has(memberId), true);
  assert.equal(cloud.state.profiles.has(memberId), true);
});

test("V2.2.2 service role and repository boundaries stay explicit", async () => {
  assert.equal(serviceRoleStatus(env).enabled, true);
  assert.equal(serviceRoleStatus({}).enabled, false);
  await assert.rejects(
    () => provisionWorkspaceMember("token", workspaceId, memberInput, { env: { ...env, SUPABASE_SERVICE_ROLE_KEY: "" }, fetchImpl: fakeCloud().fetchImpl }),
    (error) => error.code === "SERVICE_ROLE_REQUIRED"
  );
  const backend = await fs.readFile(path.join(process.cwd(), "lib", "backend", "supabase.mjs"), "utf8");
  const settings = await fs.readFile(path.join(process.cwd(), "app", "settings", "integrations", "page.js"), "utf8");
  assert.match(backend, /app_metadata\?\.must_change_password === true/);
  assert.match(settings, /ProvisionMemberForm/);
  await assert.rejects(fs.access(path.join(process.cwd(), "supabase", "migrations", "010_v222_account_admin.sql")));
});
